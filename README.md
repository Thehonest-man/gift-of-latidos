# Gift of Latidos — email + WhatsApp notifications

This is a Netlify-ready version of the website. The browser never contains your provider keys; they stay in Netlify's server-side environment variables.

## What happens
When a visitor reveals a gift, the page sends the selected number to `/.netlify/functions/notify`. The function sends:
- an email through Resend;
- a WhatsApp template message through Meta WhatsApp Cloud API.

## 1. Deploy the website
1. Create a Netlify account and a new site from this project folder/repository.
2. Deploy the project. `netlify.toml` tells Netlify where the function lives.
3. Add the environment variables below in **Site configuration → Environment variables**, then redeploy.

## 2. Email setup (Resend)
Create a Resend account, verify a sending domain, and create an API key.
Set:
- `RESEND_API_KEY` = your private Resend API key
- `NOTIFY_EMAIL` = the email address that should receive alerts
- `EMAIL_FROM` = a sender address on your verified domain, e.g. `Gift of Latidos <alerts@yourdomain.com>`

For initial Resend testing, its onboarding sender may only deliver to the account owner's verified email. A verified domain is needed for normal sending.

## 3. WhatsApp setup (Meta WhatsApp Cloud API)
In Meta for Developers, create/configure a WhatsApp Business Platform app and a phone number. Create and get approval for a message template named, for example, `gift_selection_alert`, with this body:

`Gift of Latidos: someone selected gift number {{1}} — {{2}}.`

The template must contain exactly two body variables in that order. Set:
- `WHATSAPP_TOKEN` = private access token
- `WHATSAPP_PHONE_NUMBER_ID` = the sending WhatsApp phone-number ID from Meta
- `WHATSAPP_TO` = your receiving number in international format, digits only (for Ghana, e.g. country code 233 followed by the number; do not include +, spaces, or hyphens)
- `WHATSAPP_TEMPLATE_NAME` = approved template name, e.g. `gift_selection_alert`
- `WHATSAPP_TEMPLATE_LANGUAGE` = approved template language code, usually `en_US`
- `META_GRAPH_API_VERSION` = a currently supported Graph API version shown in your Meta app/dashboard

Meta may require the recipient number to be added as a test recipient while the app is in development. Follow the current requirements shown in your Meta dashboard.

## 4. Optional security setting
After deployment, set `ALLOWED_ORIGIN` to your exact website origin, e.g. `https://your-site-name.netlify.app`. This restricts browser requests to your site.

## Important
- Do not put API keys, access tokens, or private phone-number credentials in the HTML or send them in chat.
- Do not share the Netlify environment variables with visitors.
- A successful deployment alone does not mean notifications are active: both provider credentials and an approved WhatsApp template are required.
- This starter function reports an error if either channel is not configured. Check Netlify Function logs when testing.
- The page reveals the gift even if notification delivery is not configured; the status message explains that setup is incomplete.
