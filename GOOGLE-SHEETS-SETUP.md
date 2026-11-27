# Connect the registration form to Google Sheets

The Apps Script source is in [Code.gs](./Code.gs). It creates a `Form Responses` tab in the spreadsheet and adds a row for each valid registration.

## Deploy the Apps Script

1. Open the Fixity EDX spreadsheet: https://docs.google.com/spreadsheets/d/1164gWjuuuDI44586I_dds932i2lmFLvFzlRx1CrlGhk/edit
2. Select **Extensions → Apps Script**.
3. Replace the editor contents with the code from `Code.gs`, then save the project.
4. Select **Deploy → New deployment**. Choose the gear icon and select **Web app**.
5. Set **Execute as** to **Me**. Set **Who has access** to **Anyone** so visitors can submit the public form.
6. Select **Deploy**, authorize the requested spreadsheet access, and copy the web app URL ending in `/exec`.

The web app is publicly callable because the landing page is public. Keep spreadsheet sharing restricted to the people who need to see the submitted contact details.

The form also submits selected job roles. The updated script adds an **Interested roles** column to the existing response sheet when it first receives a role-aware submission. If you already deployed an earlier version, replace its source with the current `Code.gs`, then select **Deploy → Manage deployments → Edit**, choose **New version**, and deploy. The existing `/exec` URL can remain in the page.

## Add the deployment URL to the page

1. Open `Fixity EDX – Landing page.html` in a text editor.
2. Find `const FORM_ENDPOINT = "";`.
3. Paste your deployed URL between the quotes, for example:

   ```js
   const FORM_ENDPOINT = "https://script.google.com/macros/s/DEPLOYMENT_ID/exec";
   ```

4. Save and publish the HTML page together with `image.png` in the same folder.
5. Submit a test registration and confirm that a new row appears in the spreadsheet's **Form Responses** tab.

The browser sends the form as URL-encoded data using `no-cors`, which is needed for a static page posting to Apps Script. Browsers do not expose the Apps Script response in this mode, so a browser-side success message cannot confirm that Sheets accepted the row. If a test row is missing, check **Apps Script → Executions** for the server-side error.

When you change the Apps Script code later, create a new version under **Deploy → Manage deployments → Edit**, then deploy it. Keep the existing web app URL in the landing page if you update that deployment.
