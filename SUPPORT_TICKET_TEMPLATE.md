# Windsurf Support Ticket Template

Use this template when contacting Windsurf/Codeium support about the API 500 errors.

---

## Email Template

**To**: support@codeium.com (or your enterprise support contact)
**Subject**: Service Key Cannot Access Analytics API - HTTP 500 Errors

**Body**:

```
Hello Windsurf Support Team,

We are experiencing consistent HTTP 500 errors when attempting to access the
Windsurf Analytics API endpoints. All three analytics endpoints are failing
with the same error.

ISSUE DETAILS
=============
Error: HTTP 500 - "code": "unknown", "message": "an internal error occurred"

Affected Endpoints:
- POST /api/v1/UserPageAnalytics
- POST /api/v1/Analytics
- POST /api/v1/CascadeAnalytics

API Base URL: https://server.codeium.com
Service Key: xxx=
Organization: [YOUR ORGANIZATION NAME]
Plan Type: [YOUR PLAN - e.g., Enterprise, Team, etc.]

WHAT WE'VE TESTED
=================
✓ Multiple request formats (minimal, with timestamps, various combinations)
✓ Different authentication methods (body, headers, Bearer token)
✓ Various timestamp formats (RFC 3339, ISO 8601)
✓ Different time ranges (last 3 hours, last 30 days, no range)
✓ All data sources (USER_DATA, CHAT_DATA, COMMAND_DATA, CASCADE_*)

All tests consistently return HTTP 500 with "an internal error occurred".

SAMPLE REQUEST
==============
POST /api/v1/UserPageAnalytics HTTP/1.1
Host: server.codeium.com
Content-Type: application/json

{
  "service_key": "xxx=",
  "start_timestamp": "2025-10-21T18:00:00.000Z",
  "end_timestamp": "2025-10-21T21:00:00.000Z"
}

RESPONSE RECEIVED
=================
HTTP/1.1 500 Internal Server Error
Content-Type: application/json

{
  "code": "unknown",
  "message": "an internal error occurred"
}

QUESTIONS
=========
1. Does our service key have the required permissions for analytics API access?
2. Is the analytics feature enabled for our organization?
3. What plan tier is required to access the analytics API?
4. Are we using the correct API endpoint (server.codeium.com)?
5. Is there a different authentication method we should be using?
6. Are there any IP whitelisting or firewall requirements?
7. Is there a test endpoint we can use to verify our access?
8. Are there any known issues with the analytics API endpoints?
9. Do we need to request specific API access from our account manager?
10. Is there verbose logging available that could help diagnose the issue?

ADDITIONAL CONTEXT
==================
- We've verified our implementation matches the API documentation
- The same service key works for [other Windsurf features - if applicable]
- Our code is production-ready and waiting on API access
- We have InfluxDB and Grafana dashboard already set up

URGENCY
=======
This is blocking our team analytics dashboard implementation. We would
appreciate any assistance in resolving this as soon as possible.

Thank you for your help!

Best regards,
[Your Name]
[Your Title]
[Your Contact Information]
```

---

## Alternative: Slack/Discord Message Template

If Windsurf has a Slack channel or Discord for support:

```
🚨 Need Help: Analytics API Returning 500 Errors

Hi team! Getting consistent HTTP 500 errors on all analytics endpoints:
• /api/v1/UserPageAnalytics
• /api/v1/Analytics
• /api/v1/CascadeAnalytics

Service Key: ntGU_53yD...
Error: "an internal error occurred"

Questions:
1. Does my key have analytics API permissions?
2. Is analytics enabled for my org?
3. Correct endpoint: server.codeium.com?

Tested:
✓ Multiple request formats
✓ Different auth methods
✓ Various time ranges
All fail with same 500 error

Any ideas? Thanks! 🙏
```

---

## GitHub Issue Template

If there's a public issue tracker:

**Title**: Analytics API returns HTTP 500 "internal error occurred"

**Labels**: bug, api, analytics

**Body**:

```markdown
## Description
All Windsurf Analytics API endpoints are returning HTTP 500 errors with the
message "an internal error occurred".

## Environment
- API Base URL: https://server.codeium.com
- Service Key: ntGU_53yD... (masked)
- Date: 2025-10-21
- Client: Node.js axios

## Affected Endpoints
- [ ] POST /api/v1/UserPageAnalytics
- [ ] POST /api/v1/Analytics
- [ ] POST /api/v1/CascadeAnalytics

## Steps to Reproduce
1. Create request with service_key in body
2. POST to any analytics endpoint
3. Receive HTTP 500 error

## Request Example
```json
POST /api/v1/UserPageAnalytics
Content-Type: application/json

{
  "service_key": "xxx=",
  "start_timestamp": "2025-10-21T18:00:00.000Z",
  "end_timestamp": "2025-10-21T21:00:00.000Z"
}
```

## Response
```json
HTTP/1.1 500 Internal Server Error

{
  "code": "unknown",
  "message": "an internal error occurred"
}
```

## What I've Tried
- [x] Different request formats
- [x] Various authentication methods
- [x] Multiple timestamp formats
- [x] Different time ranges
- [x] All data sources

All attempts result in the same 500 error.

## Expected Behavior
Should return 200 with analytics data or 403 if unauthorized.

## Actual Behavior
Returns 500 "internal error occurred" for all requests.

## Additional Context
- Implementation follows API documentation
- TypeScript with full type safety
- Works with proper authentication (presumably)
```

---

## Contact Information

**Primary Support Channels**:
- Email: support@codeium.com
- Website: https://codeium.com/contact
- Enterprise Support Portal: [Your enterprise support link]

**Alternative Channels**:
- Community Forum: https://community.codeium.com (if exists)
- GitHub Issues: https://github.com/Exafunction/codeium (if applicable)
- Discord: [Link if available]

**Escalation Path**:
1. Submit support ticket via email
2. If no response in 24h, reach out via website contact form
3. If enterprise customer, contact your account manager
4. Check community forums for similar issues

---

## What to Include in Your Ticket

1. **Service Key**: xxx=
2. **Organization Name**: [Your org]
3. **Plan Type**: [Your plan]
4. **Error Details**: HTTP 500 "internal error occurred"
5. **Tested Endpoints**: All 3 analytics endpoints
6. **Request Examples**: Use samples from API_DIAGNOSTIC_REPORT.md
7. **Time**: 2025-10-21
8. **Urgency**: Blocking production dashboard implementation

---

## Follow-Up Actions

After submitting ticket:

1. **Track Ticket Number**: Save reference for follow-up
2. **Set Reminder**: Check for response in 24 hours
3. **Document Response**: Note any API changes or requirements
4. **Update Code**: Apply any changes recommended by support
5. **Test Again**: Verify resolution with test scripts
6. **Update Team**: Inform team of resolution and timeline

---

## Expected Responses from Support

### Scenario 1: Permissions Issue
"Your service key needs to be upgraded to include analytics access..."
→ Action: Request permission upgrade

### Scenario 2: Feature Not Enabled
"Analytics is not enabled for your organization..."
→ Action: Request analytics feature activation

### Scenario 3: Wrong Key Type
"You need an analytics-specific API key..."
→ Action: Request proper API key

### Scenario 4: Plan Limitation
"Analytics API is only available on Enterprise plan..."
→ Action: Upgrade plan or discuss options

### Scenario 5: Server Issue
"We're experiencing issues with analytics endpoints..."
→ Action: Wait for resolution, ask for ETA

---

## Test After Resolution

Once you get a response from support:

```bash
# Run diagnostic tests again
npx ts-node test-api.ts

# If successful, run the collector
npm start collect -- --last-3-hours

# Check data in InfluxDB
curl -X POST "http://localhost:8086/api/v2/query?org=windsurf-org" \
  -H "Authorization: Token YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"query": "from(bucket:\"windsurf_analytics\") |> range(start: -1h)"}'
```

---

**Good luck! Keep this template handy for your support ticket.**
