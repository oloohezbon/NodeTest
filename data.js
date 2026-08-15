
require('dotenv').config()
const axios = require("axios");
const https = require('https');
const express = require('express');
const CryptoJS = require("crypto-js");
const crypto = require('crypto');
const mailer = require('nodemailer')
const app = express();
const bodyParser = require('body-parser')
const jsonParser = bodyParser.json();

// smtpProtocol = mailer.createTransport({
//   host: process.env.MAIL_HOST,
//   port: process.env.MAIL_PORT,
//   secure: false,
//   // requireTLS: true,
//   auth: {
//     user: process.env.MAIL_USERNAME,
//     pass: process.env.MAIL_PASSWORD
//   },
//   tls: {
//     // ciphers: 'SSLv3',
//     rejectUnauthorized: false
//   }
// })

const smtpProtocol = mailer.createTransport({
  host: "10.144.27.11",
  port: 25,
  secure: false,
  //logger: true,
  ignoreTLS: true,
  secureConnection: false,
  auth: {
    user: "e-notifications@stanbic.com",
    pass: "Burundi@12345"
  },
  tls: {
    // ciphers: 'SSLv3',
    rejectUnauthorized: false
  }
})

const urlExceptions = ["https://healthyu/placeholderurl/prod"]
const assetMngmntAccounts = ["0100013642798", "0100013736507","0100013642812"]
const airtelAccounts = ["0100005988149"]
const shaAccounts = ["0100017252164"] 
//0100017252164
const ncwscAccounts = ["0100012813583"]


const kpaAccounts = ["0100009442566", "0100009442582"]

function isNumeric(str) {
  if (typeof str != "string") return false // we only process strings!
  return !isNaN(str) && // use type coercion to parse the _entirety_ of the string (`parseFloat` alone does not do this)...
    !isNaN(parseFloat(str)) // ...and ensure strings of whitespace fail
}
app.use(jsonParser);

app.post('/json-callback', jsonParser,

  function get_loan_payload(req, res) {
    (async () => {
      let data_load = req.body;
      let api_key = req.body.ApiKey;
      let post_url = req.body.CallbackUrl;
      let processed_data = {
        "RequestId": req.body.RequestId,
        "UniqueRef": req.body.UniqueRef,
        "TimeStamp": req.body.TimeStamp,
        "CustomerId": req.body.CustomerId,
        "CustomerName": req.body.CustomerName,
        "MobileNumber": req.body.MobileNumber,
        "TransactionId": req.body.TransactionId,
        "CallbackUrl": req.body.CallbackUrl,
        "PaymentRef": req.body.PaymentRef,
        "EntityName": req.body.EntityName,
        "EntityProduct": req.body.EntityProduct,
        "TxnStatus": req.body.TxnStatus,
        "LoanId": req.body.LoanId,
        "DisbursedAmount": req.body.DisbursedAmount,
        "ExpiryDate": req.body.ExpiryDate,
        "NextDueAmount": req.body.NextDueAmount,
        "NextDueDate": req.body.NextDueDate
      };




      if (urlExceptions.includes(post_url)) {
        console.log("==========================Post to URL Exempted=================================")
        res.status(200).send('ok')
      } else if (assetMngmntAccounts.includes(req.body.BusinessAccountNo)) {
        console.log("==========================Asset Management=================================")
        res.status(200).send('ok')

        let asset_req = JSON.stringify(req.body)

        const response = axios.post('http://localhost:7001/asset-mngmnt', asset_req, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .catch(err => {
            console.log(err)
          })

      } else if (airtelAccounts.includes(req.body.BusinessAccountNo)) {
        console.log("==========================Airtel=================================")
        res.status(200).send('ok')

        let airtel_req = JSON.stringify(req.body)

        const response = axios.post('http://localhost:7002/airtel-allocation', airtel_req, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .catch(err => {
            console.log(err)
          })

      }

      else if (shaAccounts.includes(req.body.BusinessAccountNo)) {
        console.log("==========================SHA NOTIFICATION=================================")
        res.status(200).send('ok')

        let sha_req = JSON.stringify(req.body)

        const response = axios.post('http://localhost:7005/sha-payment', sha_req, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .catch(err => {
            console.log(err)
          })

      }

      else if (ncwscAccounts.includes(req.body.BusinessAccountNo)) {

      console.log("Hi");
        console.log("==========================NCWSC NOTIFICATION=================================")
        res.status(200).send('ok')

        let sha_req = JSON.stringify(req.body)

        const response = axios.post('http://localhost:7007/ncwsc-payment', sha_req, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .catch(err => {
            console.log(err)
          })

      }else if (kpaAccounts.includes(req.body.BusinessAccountNo)) {
        console.log("==========================KPA Notification=================================")
        res.status(200).send('ok')

        let kpa_req = JSON.stringify(req.body)

        const response = axios.post('http://localhost:7003/kpa-notification', kpa_req, {
          headers: {
            'Content-Type': 'application/json'
          }
        })
          .catch(err => {
            console.log(err)
          })

      }

      else if (req.body.BusinessAccountNo.toString() == '0100015112829') {
        console.log("==========================SHA Notification=================================");
        SHAService.getToken()
          .then(response => {
            const token = response.data.bearerToken;
            return SHAService.sendRequest(token, req);
          })
          .then(response => {
            console.log('Response:', response.data);
          })
          .catch(error => {
            console.error('Error:', error);
          });

        final_object = {};

      }else {

        const httpsAgent = new https.Agent({
          rejectUnauthorized: false, // (NOTE: this will disable client verification)
        });


        let final_object = { ...req.body };
        if (!isNumeric(req.body.MSISDN) && isNumeric(req.body.BusinessAccountNo)) {
          final_object.MSISDN = req.body.BusinessAccountNo;
        }
        if (isNumeric(req.body.MobileNumber)) {
          final_object.CustomerId = req.body.MobileNumber
        }


        if (req.body.hasOwnProperty('ApiSecret')) {
          // console.log("HASHING PAYLOAD=  "+req.body.TransAmount.replace(/\s/g, ''));

          // console.log("HASHING PAYLOAD=  "+ req.body.TransAmount.replace(/\s/g, '').replace(/[0-9]/g, '').replace('.',''));
          let AMOUNT = req.body.TransAmount.replace(/\s/g, '').replace(/^\D+/g, '');
          let CURRENCY = req.body.TransAmount.replace(/\s/g, '').replace(/[0-9]/g, '').replace('.', '');
          let Message1 = req.body.apiClientId + "" + req.body.BillRefNumber + "" + req.body.TransAmount.replace(/\s/g, '').replace('KES', '') + "KES" + req.body.ThirdPartyTransID + "" + req.body.TransTime + "JOHN DOE" + req.body.BusinessAccountNo + "" + req.body.ApiSecret;
          let Message
          let newEcitizenDate
          let ecitizenRef
          if (req.body.BusinessAccountNo === '0100012673919' || req.body.BusinessAccountNo === '0100012673908') {
            // The section below deals with hashing Ecitizen message specifically
            let ecitizenDateTimeArray = req.body.TransTime.split(" ")

            let ecitizenDateArray = ecitizenDateTimeArray[0].split("/")

            let [hour, minute] = ecitizenDateTimeArray[2].split(":")
            let suffix = minute.slice(-2);
            minute = minute.slice(0, -2);
            if (suffix == "PM" && hour != "12") {
              hour = +hour + 12;
            }
            if (suffix == "AM" && hour == "12") {
              hour = "00";
            }
            let newEcitizenTime = `${hour}:${minute}:00`;

            newEcitizenDate = ecitizenDateArray[2] + "-" + ecitizenDateArray[1] + "-" + ecitizenDateArray[0] + " " + newEcitizenTime

            //trim Ecitizen prefix
            ecitizenRef = req.body.BillRefNumber.replace("ECITIZEN", "")

            Message = req.body.apiClientId + "" + ecitizenRef + "" + AMOUNT + CURRENCY + "" + req.body.ThirdPartyTransID + "" + newEcitizenDate + "" + req.body.PaymentDetails.trim() + "" + final_object.MSISDN + "" + req.body.ApiSecret;

          } else {
            Message = req.body.apiClientId + "" + req.body.BillRefNumber + "" + AMOUNT + CURRENCY + "" + req.body.ThirdPartyTransID + "" + req.body.TransTime + "" + req.body.PaymentDetails.trim() + "" + req.body.BusinessAccountNo + "" + req.body.ApiSecret;
          }

          console.log("START===========================================================================")
          console.log(`Message: ${Message}`);
          let hash = crypto.createHmac('sha256', req.body.ApiKey).update(Message).digest().toString('base64');

          const expectedSignature = CryptoJS.HmacSHA256(Message, req.body.ApiKey);
          const Base64 = CryptoJS.enc.Base64.stringify(expectedSignature);
          console.log(expectedSignature.toString());

          const encoded = Buffer.from(expectedSignature.toString(), 'utf8').toString('base64')

          //console.log(`Key: ${req.body.ApiKey}`);

          //console.log(`Signature: ${expectedSignature.toString()}`);

          //console.log(`Encoded: ${encoded}`);

          function getFormattedTimestamp() {
            const date = new Date();
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0'); // Add leading zero for single-digit months
            const day = String(date.getDate()).padStart(2, '0'); // Add leading zero for single-digit days
            const hours = String(date.getHours()).padStart(2, '0'); // Add leading zero for single-digit hours
            const minutes = String(date.getMinutes()).padStart(2, '0'); // Add leading zero for single-digit minutes
            const seconds = String(date.getSeconds()).padStart(2, '0'); // Add leading zero for single-digit seconds

            const timestamp = `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
            return timestamp;
          }

          function removeWord(str, wordToRemove) {
            const regex = new RegExp(`\\b${wordToRemove}\\b`, 'g');  // Ensures whole word match
            return str.replace(regex, '');
          }

          const hash_object = {
            "secureHash": encoded
          }

          if (req.body.BusinessAccountNo === '0100012673919' || req.body.BusinessAccountNo === '0100012673908') {
            let ecitizenObject = {
              "api_client_id": req.body.apiClientId,
              "ref_no": ecitizenRef,
              "amount": AMOUNT,
              "currency": CURRENCY,
              "gateway_transaction_id": req.body.ThirdPartyTransID,
              "gateway_transaction_date": newEcitizenDate,
              "customer_name": req.body.PaymentDetails.trim(),
              "customer_account_number": final_object.MSISDN,
              "secure_hash": encoded,
            }
            final_object = ecitizenObject
          }

          //       if(req.body.BusinessAccountNo.toString() == '0100007535273'){

          //      let validationObject = {
          //        "palno": req.body.BillRefNumber
          //     }

          // Make the POST request to the PAL Validator API
          //       axios.post('http://localhost:3100/validate-pal/', validationObject, {
          //      }).then(response => {
          //      res.json(response.data);
          //       final_object = { ...final_object, ...hash_object };


          //  })
          // .catch(error => {
          //      if (error.response) {
          //         res.status(error.response.status).json(error.response.data);
          //          final_object = {}
          //      } else {
          //          res.status(500).json({ message: error.message });
          //            final_object = {}
          //      }
          //   });



          //   }


          else if (req.body.BusinessAccountNo.toString() == '0100013237101') {

            const formattedTimestamp = getFormattedTimestamp();
            const Amount = removeWord(req.body.TransAmount, "KES");

            let mobilife_data = {
              "AmountPaid": AMOUNT,
              "TransactionDate": formattedTimestamp,
              "CollectionMethod": "STO",
              "UniqueReference": req.body.BillRefNumber,
              "TransactionReference": req.body.TransID,
              "TransactionClassification": "Premium Success",
              "ApiKey": "b94LAN5nQZ7xOvRM8UqYBKDySJkl6EaHt2cTieo01fCmudzW",
            };
            final_object = mobilife_data
          }
          else {
            final_object = { ...final_object, ...hash_object };
            final_object.ApiKey = "";
            final_object.ApiSecret = "";
          }

        }

        console.log(final_object);

        let headers = {
          'Content-Type': 'application/json',
          'API-KEY': api_key
        };

        // axiosRetry(axios, {
        //   retries: 3,
        //   retryDelay: (retryCount) => {
        //     console.log(`retry attempt: ${retryCount}`)
        //     return retryCount * 15000
        //   }
        //   // retryCondition(error){
        //   //   if (error.response.status !== 200 || error.response.status !== 201){
        //   //     return true
        //   //   } else{
        //   //     return false
        //   //   }
        //   // }
        // })


        axios.interceptors.response.use(undefined, (err) => {
          const { config, message, status } = err;
          if (!config || !config.retry) {
            return Promise.reject(err);
          }
          // retry while Network timeout or Network Error
          // if (!(message.includes("timeout") || message.includes("Network Error"))) {
          //   return Promise.reject(err);
          // }
          if (status !== 201 || status !== 200) {
            config.retry -= 1;
            const delayRetryRequest = new Promise((resolve) => {
              setTimeout(() => {
                console.log("Retrying the post request to:", config.url);
                resolve();
              }, config.retryDelay || 10000);
            });
            return delayRetryRequest.then(() => axios(config));
          }
        });

        const post_data = await axios.post(post_url, final_object, { httpsAgent, headers, retry: 1, retryDelay: 10000 })
          .then(function (response) {
            let obj = {
              'status': response.status,
              'statusText': response.statusText
            }

            // send success T24 callback
            let recon_payload = {
                "ReferenceId": req.body.ThirdPartyTransID | req.body.BillRefNumber | req.body.InvoiceNumber,
                "T24Reference": req.body.TransID,
                "Status": "Success"
              };

            console.log(recon_payload)

            const T24_response = axios.post("http://localhost:7006/recon", recon_payload,{ httpsAgent, headers, retry: 3, retryDelay: 10000 })
              .then(function(response){
                let obj = {
                    'status': response.status,
                    'statusText': response.statusText
                  }

                  console.log(`T24 response: ${obj}`);
              })
              .catch(function (error) {
                let obj = {
                  'data': {
                    'code': error.code,
                    'message': error.message,

                  },
                  'status': 500

                }

            // send Failed T24 callback
            let recon_payload = {
                "ReferenceId": req.body.ThirdPartyTransID | req.body.BillRefNumber | req.body.InvoiceNumber,
                "T24Reference": req.body.TransID,
                "Status": "Failed"
              };

            console.log(recon_payload)

            const T24_response = axios.post("http://localhost:7006/recon", recon_payload,{ httpsAgent, headers, retry: 3, retryDelay: 10000 })
              .then(function(response){
                let obj = {
                    'status': response.status,
                    'statusText': response.statusText
                  }

                  console.log(`T24 response: ${obj}`);
              })

                console.log("Failed to reach T24 after 3 retries.")
                console.log(`T24 posting error: ${obj}`)

              })

            // console.log(final_object);
            console.log(obj);
            console.log("END===========================================================================")
            return response;

          })
          .catch(function (error) {
            let obj = {
              'data': {
                'code': error.code,
                'message': error.message,

              },
              'status': 500

            }
            // console.log(final_object);
            console.log("Failed after 3 retries.")
            console.log(obj);

            let mailOption = {
              // from: process.env.MAIL_FROM,
              // to: process.env.MAIL_RECIPIENT,
              from: "Notifications-Monitoring-Alerts@stanbic.com",
              to: "kilele@stanbic.com",
              subject: "URGENT: Failed Notification Alert",
              html: `<p>A notification has failed to go out after 3 attempts and needs urgent attention.</p>
              <p>Notification Details:</p>
              <ul>
              <li>Account Number: ${req.body.BusinessAccountNo}</li>
              <li>Timestamp: ${req.body.TransTime}</li>
              <li>Unique Transaction ID: ${req.body.TransID}</li>
              <li>BillRefNumber: ${req.body.BillRefNumber}</li>
              <li>Transaction Amount: ${req.body.TransAmount}</li>
              <li>Payment Details: ${req.body.PaymentDetails}</li>
              <li>Recipient Call-back URL: ${post_url}</li>
              </ul>
              <p>Automated message</p>
              <p>API Notifications Service</p>
              `
            }
            console.log("Sending Email Alert....")

            // smtpProtocol.sendMail(mailOption, function(err, response){
            //   if(err){
            //     console.log(err)
            //     console.log("END===========================================================================")
            //   } else{
            //     console.log("Message sent.")
            //     console.log("END===========================================================================")
            //   }

            //   smtpProtocol.close()
            // })

            return obj;
          });
        res.status(post_data.status).send(post_data.data);

      }
    })();

  });
const xml = require('xml');
require('body-parser-xml')(bodyParser);

app.use(
  bodyParser.xml({
    limit: '1MB', // Reject payload bigger than 1 MB
    xmlParseOptions: {
      normalize: true, // Trim whitespace inside text nodes
      normalizeTags: true, // Transform tags to lowercase
      explicitArray: false, // Only put nodes in array if >1
    },
  }),
);

app.post('/xml-callback',

  function get_esb_payload(req, res) {
    (async () => {
      var data_load = req.body;
      let api_key = req.body.letter.apikey;
      let post_url = req.body.letter.callbackurl;
      let processed_data = {
        "TransactionType": req.body.letter.txndescr,
        "TransID": req.body.letter.ourtxnreference,
        "TransTime": req.body.letter.date,
        "TransAmount": req.body.letter.txnamount,
        "BusinessShortCode": req.body.letter.accountno,
        "BusinessAccountNo": req.body.letter.accountno,
        "BillRefNumber": req.body.letter.thirdpartyref,
        "InvoiceNumber": req.body.letter.thirdpartyref,
        "OrgAccountBalance": req.body.letter.availablebalance,
        "AvailableAccountBalance": req.body.letter.availablebalance,
        "ThirdPartyTransID": req.body.letter.thirdpartyref,
        "MSISDN": req.body.letter.msisdn,
        "PaymentDetails": req.body.letter.narrative,
        "FirstName": req.body.letter.narrative,
        "MiddleName": req.body.letter.narrative,
        "LastName": req.body.letter.narrative
      };

      // console.log(api_key)
      const httpsAgent = new https.Agent({
        rejectUnauthorized: false, // (NOTE: this will disable client verification)

      });
      let headers = {
        'Content-Type': 'application/json',
        'API-KEY': api_key
      };
      console.log("START===========================================================================")


      // axiosRetry(axios, {
      //   retries: 3,
      //   retryDelay: (retryCount) => {
      //     console.log(`retry attempt: ${retryCount}`)
      //     return retryCount * 15000
      //   }
      // })

      axios.interceptors.response.use(undefined, (err) => {
        const { config, message } = err;
        if (!config || !config.retry) {
          return Promise.reject(err);
        }
        // retry while Network timeout or Network Error
        // if (!(message.includes("timeout") || message.includes("Network Error"))) {
        //   return Promise.reject(err);
        // }
        config.retry -= 1;
        const delayRetryRequest = new Promise((resolve) => {
          setTimeout(() => {
            console.log("Retrying the post request to:", config.url);
            resolve();
          }, config.retryDelay || 3000);
        });
        return delayRetryRequest.then(() => axios(config));
      });

      const post_data = await axios.post(post_url, processed_data, { httpsAgent, headers, retry: 3, retryDelay: 60000 })
        .then(function (response) {
          let obj = {
            'status': response.status,
            'statusText': response.statusText
          }

          console.log(obj);
          return response;

        })
        .catch(function (error) {
          let obj = {
            'data': {
              'code': error.code,
              'message': error.message,

            },
            'status': 500

          }
          console.log("Failed after 3 retries.")
          console.log(obj);
          return obj;
        });
      res.status(post_data.status).send(post_data.data);
      console.log("END===========================================================================")
    })();


  });

const port = 7000
app.listen(port, (res) => {
  console.log(`Server started on port : ${port}`)
})
 
