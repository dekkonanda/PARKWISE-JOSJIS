/*
 PARKWISE V5 — ESP32 + 3x HC-SR04 + SG90 + SSD1306 OLED
 Libraries: Adafruit GFX, Adafruit SSD1306
 Wiring:
 A1 TRIG 13 ECHO 34 | A2 TRIG 14 ECHO 35 | A3 TRIG 25 ECHO 32
 Servo signal 27 | OLED SDA 21 SCL 22 (I2C 0x3C)
 Each ECHO: sensor ECHO -> 1k -> ESP32 pin; ESP32 pin -> 2k -> GND.
 IMPORTANT: servo use external regulated 5V supply; join GND with ESP32.
*/
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>
#include <ESP32Servo.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>

const char* WIFI_SSID = "NAMA_WIFI";
const char* WIFI_PASSWORD = "PASSWORD_WIFI";
const char* BASE_URL = "https://NAMA-PROJECT.vercel.app";
const char* DEVICE_KEY = "SAMAKAN_DENGAN_DEVICE_API_KEY_VERCEL";

const int trigPins[3] = {13,14,25};
const int echoPins[3] = {34,35,32};
const char* slotNames[3] = {"A1","A2","A3"};
const int SERVO_PIN=27;
const int GATE_CLOSED=0, GATE_OPEN=90;
const float OCCUPIED_CM=20.0;
Servo gateServo;
Adafruit_SSD1306 display(128,64,&Wire,-1);
float distances[3]={-1,-1,-1};
bool sensorOK[3]={false,false,false};
unsigned long lastSensor=0,lastCommand=0,lastDisplay=0,gateAutoCloseAt=0;
bool gateIsOpen=false;
const unsigned long SENSOR_INTERVAL=1500, COMMAND_INTERVAL=1200;

float readDistance(int i){
 digitalWrite(trigPins[i],LOW);delayMicroseconds(3);
 digitalWrite(trigPins[i],HIGH);delayMicroseconds(10);digitalWrite(trigPins[i],LOW);
 unsigned long duration=pulseIn(echoPins[i],HIGH,25000);
 if(duration==0)return -1;
 float cm=duration*0.0343/2.0;
 if(cm<1 || cm>400)return -1;
 return cm;
}
void showOLED(){
 display.clearDisplay();display.setTextColor(SSD1306_WHITE);
 display.setTextSize(1);display.setCursor(0,0);display.println("PARKWISE SMART PARKING");
 display.drawLine(0,12,128,12,SSD1306_WHITE);
 for(int i=0;i<3;i++){
  display.setCursor(0,18+i*14);display.print(slotNames[i]);display.print(": ");
  if(!sensorOK[i])display.print("SENSOR ERROR");
  else if(distances[i]<=OCCUPIED_CM)display.print("TERISI");
  else display.print("KOSONG");
  if(sensorOK[i]){display.print(" ");display.print((int)distances[i]);display.print("cm");}
 }
 display.display();
}
String apiUrl(String path){return String(BASE_URL)+path;}
void postReadings(){
 if(WiFi.status()!=WL_CONNECTED)return;
 WiFiClientSecure client;client.setInsecure(); // Prototype only; use certificate validation for production.
 HTTPClient http;
 if(!http.begin(client,apiUrl("/api/sensor-update")))return;
 http.addHeader("Content-Type","application/json");http.addHeader("x-device-key",DEVICE_KEY);
 StaticJsonDocument<512> doc;JsonArray arr=doc.createNestedArray("readings");
 for(int i=0;i<3;i++){JsonObject o=arr.createNestedObject();o["slot_code"]=slotNames[i];if(distances[i]<0)o["distance_cm"]=nullptr;else o["distance_cm"]=distances[i];}
 String payload;serializeJson(doc,payload);http.POST(payload);http.end();
}
void ackCommand(long id,bool ok){
 if(WiFi.status()!=WL_CONNECTED)return;
 WiFiClientSecure client;client.setInsecure();HTTPClient http;
 if(!http.begin(client,apiUrl("/api/device-ack")))return;
 http.addHeader("Content-Type","application/json");http.addHeader("x-device-key",DEVICE_KEY);
 StaticJsonDocument<128>d;d["id"]=id;d["ok"]=ok;String p;serializeJson(d,p);http.POST(p);http.end();
}
void pollCommand(){
 if(WiFi.status()!=WL_CONNECTED)return;
 WiFiClientSecure client;client.setInsecure();HTTPClient http;
 if(!http.begin(client,apiUrl("/api/device-command")))return;
 http.addHeader("x-device-key",DEVICE_KEY);
 int code=http.GET();if(code==200){DynamicJsonDocument d(512);deserializeJson(d,http.getString());
  if(!d["command"].isNull()){long id=d["command"]["id"];String action=d["command"]["action"].as<String>();
   if(action=="open"){gateServo.write(GATE_OPEN);gateIsOpen=true;gateAutoCloseAt=millis()+5000;}else{gateServo.write(GATE_CLOSED);gateIsOpen=false;}delay(650);ackCommand(id,true);
  }
 }http.end();
}
void setup(){
 Serial.begin(115200);for(int i=0;i<3;i++){pinMode(trigPins[i],OUTPUT);pinMode(echoPins[i],INPUT);}
 gateServo.setPeriodHertz(50);gateServo.attach(SERVO_PIN,500,2400);gateServo.write(GATE_CLOSED);
 Wire.begin(21,22);display.begin(SSD1306_SWITCHCAPVCC,0x3C);display.clearDisplay();display.display();
 WiFi.begin(WIFI_SSID,WIFI_PASSWORD);display.setTextSize(1);display.setTextColor(SSD1306_WHITE);display.setCursor(0,0);display.println("Connecting WiFi...");display.display();
}
void loop(){
 unsigned long now=millis();
 if(gateIsOpen && (long)(now-gateAutoCloseAt)>=0){gateServo.write(GATE_CLOSED);gateIsOpen=false;}
 if(WiFi.status()!=WL_CONNECTED){WiFi.reconnect();}
 if(now-lastSensor>=SENSOR_INTERVAL){
  lastSensor=now;
  for(int i=0;i<3;i++){distances[i]=readDistance(i);sensorOK[i]=distances[i]>=0;delay(70);}
  postReadings();
 }
 if(now-lastCommand>=COMMAND_INTERVAL){lastCommand=now;pollCommand();}
 if(now-lastDisplay>=1000){lastDisplay=now;showOLED();}
}
