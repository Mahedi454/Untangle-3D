# UNTANGLE 3D – Online Setup Guide (Supabase + email code sign-in)

Players sign in by typing their email and then a 6-digit code sent to that email. Progress, username
and rewards are saved to that account, so a new phone or a reinstall restores everything.

Do these steps once. Dashboard wording can differ slightly between versions. Without this setup the
game still runs fully offline (no sign-in screen).

## Part 1 – Supabase project and keys

1. https://supabase.com > **New project** (name `untangle-3d`, save the database password, pick a region).
2. Project URL: click **Connect** at the top, or **Project Settings > Data API**. Use only
   `https://<ref>.supabase.co` (no `/rest/v1/`, no trailing slash).
3. Key: **Project Settings > API Keys > Publishable key** (`sb_publishable_...`), or the legacy
   `anon` key. Never use the secret / service_role key in the app.

## Part 2 – Create the tables

1. **SQL Editor > New query**, paste all of `supabase/migrations/0001_init.sql`, click **Run**.
2. Do the same with `supabase/migrations/0002_change_username.sql` (lets players change their username once every 30 days).
3. Check **Table Editor**: `profiles`, `cloud_saves`, `reserved_usernames`.

## Part 3 – Turn on email codes

> **Supabase only lets you edit email templates after custom SMTP is enabled.** Do **Part 4 first**, then come back to step 2 below.

1. **Authentication > Sign In / Providers > Email**: make sure **Enable Email provider** is on.
   - If you see **Email OTP Length**, set it to **6**. If you see **Email OTP Expiration**, the default (1 hour) is fine.
   - **Confirm email** can stay on; the code itself confirms the address.
2. **Authentication > Email Templates**. The default emails contain a *link*; the app needs the *code*.
   Edit **both** of these templates and put `{{ .Token }}` in the body:
   - **Magic Link** (sent to existing players)
   - **Confirm signup** (sent the first time an email is used)

   Example body for both:

   ```html
   <h2>Your UNTANGLE 3D code</h2>
   <p>Enter this code in the app:</p>
   <h1 style="letter-spacing:6px">{{ .Token }}</h1>
   <p>It expires in one hour. If you did not request it, ignore this email.</p>
   ```

   Click **Save** on each. Without `{{ .Token }}` players receive a link instead of a code.
3. No redirect URLs or Google settings are needed any more.

## Part 4 – Custom SMTP (required to edit templates)

**Quickest for testing: Gmail**
1. Google Account > Security > turn on **2-Step Verification**.
2. https://myaccount.google.com/apppasswords > name it `Supabase` > **Create** > copy the 16-letter password (no spaces).
3. Supabase > **Authentication > Emails > SMTP Settings** > **Enable custom SMTP**:
   sender email = your Gmail, sender name = `UNTANGLE 3D`, host `smtp.gmail.com`, port `465`,
   username = your full Gmail, password = the app password. **Save**.
4. **Authentication > Rate Limits**: raise emails per hour (e.g. 30).

Gmail allows about 500 emails/day and may land in spam more often. For a public launch use a service
with your own domain (Resend, Brevo, SendGrid, Amazon SES); only the five SMTP fields change.

## Part 4b – Email sending limits (important)

Supabase's built-in email sender is for testing only: it allows **about 2-3 emails per hour** for the
whole project and may only deliver to your team members. For real players set up your own SMTP:

1. Create an account at an email service (Resend, Brevo, SendGrid, Amazon SES...) and verify your sending domain.
2. **Authentication > Emails > SMTP Settings** (or **Project Settings > Authentication**): enable
   **Custom SMTP** and enter the host, port, username, password, sender email and sender name.
3. Raise **Rate Limits** (Authentication > Rate Limits) to what you need, e.g. 30 emails/hour to start.

## Part 5 – Put the keys in the app

Edit `.env` in the project folder (no quotes, no spaces):

```
EXPO_PUBLIC_SUPABASE_URL=https://abcdefgh.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=sb_publishable_xxxxxxxx
```

Restart with `npx expo start -c` (the app reads `.env` only at startup).

## Part 6 – Test

1. Open the app: splash > onboarding > **Sign in to save your progress**.
2. Type your email > **Send code**. Open the email, copy the 6-digit code.
3. Type the code (it submits automatically after 6 digits). Then choose your username.
4. Check **Table Editor**: a row in `profiles` (your username) and, a few seconds after playing, in `cloud_saves`.
5. **Settings > Sign out**, then sign in again with the same email: username and progress come back.
6. Try the same username (any capitalization) with a second email: it must say the name is taken.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| No sign-in screen | `.env` empty/missing or Metro not restarted: `npx expo start -c`. |
| Email contains a link, not a code | `{{ .Token }}` missing from the **Magic Link** / **Confirm signup** template (Part 3). |
| "Too many attempts" | Built-in email limit (Part 4) or you requested codes too fast. Wait a minute, or set up SMTP. |
| No email arrives | Check spam; built-in sender only emails team members; verify SMTP settings. |
| "Code is not correct or has expired" | Use the newest code only; each resend invalidates the previous one. |
| "Can't reach the server" | No internet, wrong URL/key, or the SQL from Part 2 was not run. |
| Username says taken | Another account owns it (names are case-insensitive). |

## Not covered yet

Server-validated rewards, global leaderboards, guilds and the Global Wonder Project need further
migrations and server functions (`docs/ARCHITECTURE.md`, Phases 5-6). Cloud saves are written by the
client and are a backup, not an anti-cheat source.

## Arena backend (migration 0003)

Run `supabase/migrations/0003_arena_authority.sql` in the Supabase SQL editor (after 0001 and 0002).
It adds server-owned trophies (`player_stats`), the battle log, `record_battle` (the server decides
who won and applies a rate limit), `get_arena_leaderboard` and a trigger that validates cloud saves
and overwrites forged trophies. Until it is run, battles and trophies stay local and the global
ranking shows "sign in and go online".
