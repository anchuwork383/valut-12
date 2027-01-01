# Vault 512

## Deploy
1. Put this folder in a GitHub repo and import it at vercel.com/new (or run `npx vercel`).
2. In the project's Storage tab, create a **Blob** store with **Private** access and connect it. Include the read-write token (`BLOB_READ_WRITE_TOKEN`).
3. In Settings > Environment Variables, add `APP_PASSWORD` (use a long one, 16+ characters).
4. Redeploy.

## Good to know
- 512 GB is the app's limit, not free space. Hobby includes 1 GB of Blob storage and 10 GB transfer a month; Blob is blocked if you exceed them. 512 GB needs Pro and is billed by usage.
- "Keep offline" saves a copy in that browser. Lock removes saved copies.
- Open the app once while online before relying on offline use. Uploading needs a connection.
- There is no strong rate limit on password guesses, only a delay. Add a Vercel Firewall rule for `/api/app`.
