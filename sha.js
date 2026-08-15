require('dotenv').config();

const fs = require('fs');
const https = require('https');
const axios = require('axios');
const express = require('express');
const mailer = require('nodemailer');

const app = express();

const SHA_BASE_URL = 'https://prd-ms-sha-payments.sha.go.ke/ms-sha-payments/api';
const TOKEN_URL = `${SHA_BASE_URL}/v1/auth/token`;
const CONFIRM_URL = `${SHA_BASE_URL}/v2/ext/inbound/confirm`;
const RECON_URL = process.env.RECON_URL || 'http://localhost:7006/recon';

const httpsAgent = createHttpsAgent();

const smtpProtocol = mailer.createTransport({
  host: process.env.MAIL_HOST,
  port: Number(process.env.MAIL_PORT),
  secure: false,
  auth: {
    user: process.env.MAIL_USERNAME,
    pass: process.env.MAIL_PASSWORD
  },
  tls: {
    rejectUnauthorized: process.env.MAIL_REJECT_UNAUTHORIZED !== 'false'
  }
});

app.use(express.json());

function createHttpsAgent() {
  const options = {
    rejectUnauthorized: process.env.SHA_REJECT_UNAUTHORIZED !== 'false'
  };

  if (process.env.SHA_CA_CERT_PATH) {
    options.ca = fs.readFileSync(process.env.SHA_CA_CERT_PATH);
  }

  return new https.Agent(options);
}

async function fetchToken() {
  const body = {
    username: process.env.SHA_USERNAME || '',
    password: process.env.SHA_PASSWORD || ''
  };

  const response = await axios.post(TOKEN_URL, body, {
    headers: {
      'Content-Type': 'application/json'
    },
    httpsAgent
  });

  if (!response.data?.bearerToken) {
    throw new Error('SHA token response did not include bearerToken');
  }

  return response.data.bearerToken;
}

function parseAmount(transAmount) {
  const rawAmount = String(transAmount || '').trim();
  const currency = rawAmount.replace(/\s/g, '').replace(/[0-9.,]/g, '');
  const amount = Number(rawAmount.replace(/\s/g, '').replace(/^\D+/g, '').replace(/,/g, ''));

  if (!currency) {
    throw new Error('Missing currency in TransAmount');
  }

  if (!Number.isFinite(amount)) {
    throw new Error('Invalid amount in TransAmount');
  }

  return { currency, amount };
}

function formatTransTime(transTime) {
  const parts = String(transTime || '').trim().split(/\s+/);
  const dateStr = parts[0];
  const timeStr = parts.find(part => /^\d{1,2}:\d{2}/.test(part));
  const period = parts.find(part => /^(AM|PM)$/i.test(part));

  if (!dateStr || !timeStr || !period) {
    throw new Error('Invalid TransTime format');
  }

  const [day, month, year] = dateStr.split('/').map(Number);
  let [hour, minute] = timeStr.replace(/[APM]/gi, '').split(':').map(Number);

  if (![day, month, year, hour, minute].every(Number.isFinite)) {
    throw new Error('Invalid TransTime date values');
  }

  if (period.toUpperCase() === 'PM' && hour !== 12) {
    hour += 12;
  } else if (period.toUpperCase() === 'AM' && hour === 12) {
    hour = 0;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function createRequestId() {
  const timestamp = Date.now().toString(36);
  const randomNum = Math.random().toString(36).substring(2, 10);
  return `${timestamp}${randomNum}`;
}

async function sendFailureAlert(req, error) {
  if (!process.env.MAIL_HOST || !process.env.MAIL_RECIPIENT) {
    return;
  }

  const mailOption = {
    from: process.env.MAIL_FROM,
    to: process.env.MAIL_RECIPIENT,
    subject: 'URGENT: Failure on SHA API',
    html: `<p>A failure occurred on SHA API.</p>
           <p>Details:</p>
           <ul>
             <li>Timestamp: ${req.body.TransTime}</li>
             <li>ID: ${req.body.TransID}</li>
             <li>Payee MSISDN: ${req.body.MSISDN}</li>
             <li>PurchaseValue: ${req.body.TransAmount}</li>
             <li>SHA Endpoint: ${CONFIRM_URL}</li>
             <li>Error: ${error.message}</li>
           </ul>
           <p>Automated message</p>
           <p>API Notifications Service</p>`
  };

  await smtpProtocol.sendMail(mailOption);
}

async function sendRecon(req) {
  const reconPayload = {
    ReferenceId: req.body.ThirdPartyTransID || req.body.BillRefNumber || req.body.InvoiceNumber,
    T24Reference: req.body.TransID,
    Status: 'Success'
  };

  await axios.post(RECON_URL, reconPayload, {
    headers: {
      'Content-Type': 'application/json'
    }
  });
}

app.post('/sha-payment', async (req, res) => {
  try {
    console.log(req.body);

    const token = await fetchToken();
    const { currency, amount } = parseAmount(req.body.TransAmount);
    const completedAt = formatTransTime(req.body.TransTime);

    const paymentPayload = {
      requestId: createRequestId(),
      thirdPartyReference: req.body.ThirdPartyTransID,
      traceId: req.body.dealReference,
      transactionReference: req.body.TransID,
      referenceNumber: req.body.BillRefNumber || req.body.InvoiceNumber,
      currency,
      amount,
      customerName: String(req.body.PaymentDetails || '').trim(),
      customerMobileNumber: req.body.MSISDN,
      CCC: 'Payment for SHA',
      completedAt
    };

    console.log(paymentPayload);

    const response = await axios.post(CONFIRM_URL, paymentPayload, {
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      httpsAgent
    });

    console.log(response.data);

    if (response.data?.succeeded !== true) {
      throw new Error(`SHA confirmation failed: ${JSON.stringify(response.data)}`);
    }

    await sendRecon(req);

    res.status(200).json({
      message: 'Request processed successfully',
      shaResponse: response.data
    });
  } catch (error) {
    console.error(error.response?.data || error.message);

    try {
      await sendFailureAlert(req, error);
    } catch (mailError) {
      console.error('Failed to send SHA failure email:', mailError.message);
    }

    res.status(502).json({
      message: 'SHA payment processing failed'
    });
  }
});

const port = Number(process.env.PORT || 7005);

app.listen(port, () => {
  console.log(`Server started on port: ${port}`);
});
