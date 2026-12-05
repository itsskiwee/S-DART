#include <DNSServer.h>
#include <WebServer.h>
#include <WiFi.h>

// Classic ESP32 Dev Module. Connect 3.3 V compatible analog input to GPIO 34.
constexpr int sensorPin = 34;
constexpr char accessPointName[] = "S-DART-Lab";
constexpr char accessPointPassword[] = "SDartLab-2026";
constexpr uint32_t hostLifetime = 20000;
const IPAddress accessPointAddress(192, 168, 4, 1);
const IPAddress subnetMask(255, 255, 255, 0);

DNSServer dns;
WebServer portal(80);
IPAddress laptopAddress;
String roomToken;
uint16_t laptopPort = 3100;
uint32_t lastAnnouncement = 0;
uint32_t lastSample = 0;
bool networkReady = false;

bool hostAvailable() {
  return roomToken.length() && millis() - lastAnnouncement < hostLifetime;
}

void registerHost() {
  const IPAddress sender = portal.client().remoteIP();
  if (hostAvailable() && sender != laptopAddress) {
    portal.send(409, "text/plain", "A laptop is already hosting this lab.");
    return;
  }
  const String token = portal.arg("token");
  const String portText = portal.arg("port");
  const long port = portText.toInt();
  if (token.length() != 43 || port < 1 || port > 65535 || String(port) != portText) {
    portal.send(400, "text/plain", "Invalid lab announcement.");
    return;
  }
  for (size_t i = 0; i < token.length(); ++i) {
    const char c = token[i];
    if (!isAlphaNumeric(c) && c != '-' && c != '_') {
      portal.send(400, "text/plain", "Invalid lab token.");
      return;
    }
  }
  laptopAddress = sender;
  laptopPort = port;
  roomToken = token;
  lastAnnouncement = millis();
  portal.send(204);
}

void showPortal() {
  String page = F(
    "<!doctype html><html lang=en><meta charset=utf-8>"
    "<meta name=viewport content='width=device-width,initial-scale=1'>"
    "<title>S-DART Lab</title><style>"
    "body{background:#eee5d5;color:#14291f;max-width:33rem;margin:12vh auto;padding:0 24px;font:17px/1.55 system-ui}"
    "h1{font:700 52px/.98 system-ui;letter-spacing:-.05em}"
    "a{color:inherit} .join{display:inline-block;background:#e25a38;padding:10px 16px;font-weight:700}"
    "</style><h1>S-DART Lab</h1>"
  );
  if (hostAvailable()) {
    const String link = "http://" + laptopAddress.toString() + ":" + String(laptopPort) + "/api/lab/join?code=" + roomToken;
    page += F("<p>The laptop is hosting the lab. Open it on both devices to use the same photo inbox.</p><p><a class=join href='");
    page += link;
    page += F("'>Open shared lab</a></p><p>If the Wi-Fi sign-in window blocks the camera, open <strong>http://192.168.4.1</strong> in Safari or Chrome and use the same button.</p>");
  } else {
    page += F("<p>Waiting for the laptop. Connect it to S-DART-Lab and keep the S-DART server running.</p><p><a href='/portal'>Check again</a></p><meta http-equiv=refresh content='4;url=/portal'>");
  }
  page += F("</html>");
  portal.sendHeader("Cache-Control", "no-store");
  portal.sendHeader("Referrer-Policy", "no-referrer");
  portal.send(200, "text/html", page);
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  WiFi.mode(WIFI_AP);
  networkReady = WiFi.softAPConfig(accessPointAddress, accessPointAddress, subnetMask)
    && WiFi.softAP(accessPointName, accessPointPassword, 6, false, 4);
  if (!networkReady) {
    Serial.println("S-DART access point failed to start.");
    return;
  }

  dns.start(53, "*", accessPointAddress);
  portal.on("/", HTTP_GET, showPortal);
  portal.on("/portal", HTTP_GET, showPortal);
  portal.on("/host", HTTP_POST, registerHost);
  portal.onNotFound([] {
    portal.sendHeader("Location", "http://192.168.4.1/portal");
    portal.sendHeader("Cache-Control", "no-store");
    portal.send(302);
  });
  portal.begin();
  Serial.println("S-DART access point: S-DART-Lab");
  Serial.println("Portal: http://192.168.4.1");
}

void loop() {
  if (networkReady) {
    dns.processNextRequest();
    portal.handleClient();
  }
  if (millis() - lastSample >= 500) {
    lastSample = millis();
    Serial.println(analogRead(sensorPin));
  }
  delay(2);
}
