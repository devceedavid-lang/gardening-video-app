# Your own Gardening Video app (step by step)

## A. Put the status workflow in n8n
1. In n8n: Workflows > top-right menu > Import from file > pick `gardening-status-workflow.json`.
2. Open the Webhook node and pick your `OnFormSubmission` header credential. Do the same on the "Get Status" webhook. If you have none, make one: Credentials > Header Auth, Name = `x-api-key`, Value = a long secret you invent.
3. Click Publish on the workflow. Do the same for the main assembler workflow.

## B. Put this app on GitHub
1. Make a new GitHub repository. Upload everything from `gardening-app.zip` (unzipped) into it.

## C. Put it on Vercel
1. vercel.com > Add New > Project > pick that repository > before pressing Deploy, open Environment Variables and add:
   - `N8N_WEBHOOK_URL` = https://renewed-flexibility-production-b4bc2819.up.railway.app/webhook/assemble-video
   - `N8N_STATUS_URL` = https://renewed-flexibility-production-b4bc2819.up.railway.app/webhook/gardening-status
   - `N8N_AUTH_HEADER` = x-api-key (the header Name from your credential)
   - `N8N_AUTH_VALUE` = the secret (the header Value from your credential)
2. Press Deploy. Open the link Vercel gives you.

## D. Test
Use a short video first. The progress bar updates every 5 seconds.
