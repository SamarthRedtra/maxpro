# MAX PRO Construction API — Quick Start

The package connects to the MAX PRO Odoo 18 Community test database using native JSON-RPC.

1. Import the Postman collection and environment from this package, then select the imported environment.
2. Confirm `ODOO_URL` is `https://demo.maxpro.qa/jsonrpc`, `ODOO_DB` is `demo_test`, and `ODOO_LOGIN` is `construction_api@maxpro.qa`.
3. Set `ODOO_API_KEY` to the key supplied separately. Keep the value private and do not commit or share it in the collection.
4. Run **1. Authentication → Server Version**, then **Authenticate**. A successful authentication stores `ODOO_UID` in the selected environment. Always check the Postman test results: Odoo can return HTTP 200 with a JSON-RPC error.
5. Run read requests to discover records. Before running create or workflow requests, enter valid `CUSTOMER_ID`, `PRODUCT_ID`, `JOURNAL_ID` and `BANK_JOURNAL_ID` values in the environment. Use IDs from the selected database and records you are authorized to use.
6. The collection captures temporary IDs after successful creates. Run dependent requests in order; do not substitute IDs of unrelated records. A unique `TEST_PREFIX` is generated for the current run. Clear it before starting a different run.

Use the API Guide for the JSON-RPC request format, supported models, workflows, synchronization and limitations. The data mapping workbook lists technical fields and relationships. This package targets `demo_test`; Production connectivity and readiness require separate confirmation.
