function normalizeText(input = "") {
  return input.trim().replace(/\s+/g, " ");
}

function detectModeIntent(text) {
  const modeMatch = text.match(/set\s+mode\s+to\s+(safe|fast|fastest)/i);
  if (!modeMatch) return null;
  return modeMatch[1].toLowerCase() === "safe" ? "safe" : "fast";
}

function extractRoute(text) {
  const routePattern = /(safe|safest|fastest)?\s*route\s+from\s+(.+?)\s+to\s+(.+)/i;
  const match = text.match(routePattern);
  if (!match) return null;
  return {
    origin: match[2].trim(),
    destination: match[3].trim()
  };
}

function extractZoneId(text) {
  const zoneMatch = text.match(/\b(zone[_\s-]?\d+)\b/i);
  return zoneMatch ? zoneMatch[1].toLowerCase().replace(/\s+/g, "_") : null;
}

function extractLocationName(text) {
  const patterns = [
    /is\s+(.+?)\s+safe\??/i,
    /risk\s+in\s+(.+)/i,
    /traffic\s+near\s+(.+)/i,
    /near\s+(.+)/i
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) return match[1].trim();
  }
  return null;
}

function isPersonalLocationRef(text) {
  return (
    /\bnear\s+me\b/i.test(text) ||
    /\bmy\s+area\b/i.test(text) ||
    /\bmy\s+location\b/i.test(text) ||
    /\baround\s+me\b/i.test(text) ||
    /\bam\s+i\s+safe\b/i.test(text) ||
    /\bis\s+(it|here|this\s+area)\s+safe/i.test(text) ||
    /\bhere\s+safe\b/i.test(text)
  );
}

function parseIncomingMessage(body = "", location = null) {
  const text = normalizeText(body);
  const lower = text.toLowerCase();

  if (location?.latitude && location?.longitude) {
    return {
      intent: "live_location",
      entities: {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude)
      },
      rawText: text
    };
  }

  const mode = detectModeIntent(text);
  if (mode) {
    return {
      intent: "set_mode",
      entities: { mode },
      rawText: text
    };
  }

  const route = extractRoute(text);
  if (route) {
    return {
      intent: "route",
      entities: route,
      rawText: text
    };
  }

  if (isPersonalLocationRef(text)) {
    return {
      intent: "request_location",
      entities: {},
      rawText: text
    };
  }

  if (lower.includes("traffic")) {
    return {
      intent: "traffic",
      entities: {
        location: extractLocationName(text)
      },
      rawText: text
    };
  }

  if (lower.includes("risk") || lower.includes("safe")) {
    return {
      intent: "zone_risk",
      entities: {
        zoneId: extractZoneId(text),
        location: extractLocationName(text)
      },
      rawText: text
    };
  }

  return {
    intent: "help",
    entities: {},
    rawText: text
  };
}

module.exports = {
  parseIncomingMessage
};
