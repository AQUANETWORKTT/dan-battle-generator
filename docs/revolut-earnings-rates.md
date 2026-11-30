# Revolut earnings conversion

Automatic Revolut quotes use the official Business API:
https://developer.revolut.com/docs/guides/manage-accounts/exchange-money

Configure `REVOLUT_BUSINESS_API_KEY` as a **server environment secret**, locally
and on the deployment. Use a Business API key with only `exchange:read` access.
This implementation uses Bearer authentication for an API key without request
signing enabled. It only calls `GET /api/1.0/rate?from=USD&to=GBP&amount=1`;
it cannot initiate an exchange or transfer.

Quotes refresh every five minutes and are validated as USD → GBP. The displayed
rate is pounds per dollar, before any transaction fees. An expired/rejected key
shows an error, never a rate falsely labelled Revolut. No API key is sent to the
browser or stored with poster templates.

Until configured, the existing ECB reference quote remains available and is
explicitly labelled as such. A manual rate can be entered in Earnings details
and saved using the existing earnings settings controls.

Completed-month chart snapshots retain their saved conversion rate and total.
Opening Earnings details does not rebuild those snapshots.
