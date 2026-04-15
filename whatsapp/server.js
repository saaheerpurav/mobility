require("dotenv").config();

const express = require("express");
const twilio = require("twilio");
const webhookRouter = require("./routes/webhook");
const { startAlertPolling } = require("./services/alertService");

const app = express();
const port = Number(process.env.PORT || 3000);

app.set("trust proxy", true);
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

function twilioValidationMiddleware(req, res, next) {
  const shouldValidate = String(process.env.TWILIO_WEBHOOK_VALIDATE || "false").toLowerCase() === "true";
  if (!shouldValidate) return next();

  const signature = req.header("x-twilio-signature");
  const authToken = process.env.TWILIO_AUTH_TOKEN;

  if (!signature || !authToken) {
    return res.status(403).json({ error: "Twilio signature validation failed." });
  }

  const protocol = req.header("x-forwarded-proto") || req.protocol;
  const host = req.header("x-forwarded-host") || req.get("host");
  const url = `${protocol}://${host}${req.originalUrl}`;

  const valid = twilio.validateRequest(authToken, signature, url, req.body);
  if (!valid) {
    return res.status(403).json({ error: "Invalid Twilio request signature." });
  }
  return next();
}

app.get("/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "sentient-mobility-grid-whatsapp-bot",
    timestamp: new Date().toISOString()
  });
});

app.use("/webhook/twilio", twilioValidationMiddleware, webhookRouter);

app.use((error, _req, res, _next) => {
  console.error("[server] Unhandled error:", error);
  res.status(500).json({ error: "Internal server error" });
});

app.listen(port, () => {
  console.log(`Bot server listening on port ${port}`);
  startAlertPolling();
});
