# Week 11: Authentication and User Management

## Authentication workflow

CampusConnect uses the existing Supabase client in `src/lib/supabase.ts`. `services/authService.ts` provides `register`, `login`, and `logout`; `src/context/AuthContext.tsx` restores the session, listens for auth changes, and exposes the session and loading state. Expo Router protects the existing tab and announcement routes when there is no session and makes the auth routes unavailable after sign-in. The Profile screen displays only the signed-in email or user ID and provides logout.

## Test account setup

1. Configure a real Supabase project URL and publishable key in the ignored root `.env`.
2. In Supabase, enable the Email provider under **Authentication → Providers**.
3. Use **Authentication → Users** or the Register screen to create a test account.
4. If email confirmation is enabled, confirm the registration email before signing in.
5. Use only accounts you control; never share passwords with classmates.

## Manual workflow tests

### Register and login

- Submit blank fields and verify local validation prevents the request.
- Register with an email address and password belonging to a test account.
- If no session is returned, confirm the app instructs the user to confirm email.
- Sign in with valid credentials and verify the protected tabs become available.
- Try invalid credentials and verify a generic safe error is shown.

### Session restoration and route protection

- While signed in, reload or restart the app and confirm the existing session is restored before protected screens render.
- Sign out, then try to open a protected tab or announcement path directly; Expo Router should route to Login.
- Sign in and try to open the auth routes; they should no longer be accessible.

### Logout

- Open Profile, confirm only the user email or ID is displayed, and press Log Out.
- Confirm the auth listener removes access to protected routes and returns to the auth area.

These are test instructions, not claims that Supabase-backed tests have passed. A configured Supabase project and test account are required to execute them.

## Week 11 exercises

1. **Authentication vs. authorization:** Authentication verifies identity, such as signing in to CampusConnect. Authorization determines allowed actions, such as RLS allowing a user to read only tasks whose `user_id` matches their authenticated ID.
2. **Wait for session restoration:** The app must know whether a stored session is valid before deciding which route is accessible. Otherwise a signed-out user could briefly see protected screens.
3. **Auth state listener:** It keeps shared UI and navigation synchronized when a user signs in, signs out, or refreshes a session.
4. **Why route guards are insufficient:** A client can be modified or API requests can be made outside the app. Database RLS must enforce data ownership on every request.
5. **Email confirmation:** Supabase may create the account without returning an active session. The user must confirm the email and then sign in.
6. **Sensitive values/practices to avoid:** Never bundle a service-role key, log access or refresh tokens, store plaintext passwords, or log user passwords.
