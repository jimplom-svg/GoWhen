# GoWhen

## Commercial-readiness boundary

The prototype includes transparent device-local profiles, consent and deletion controls, draft privacy/terms pages, a web-app manifest, data-source attribution and health/safety disclaimers. Before a public paid launch it still needs a secure account backend, production hosting, analytics/cookie consent where applicable, accessibility and security testing, a weather-data licence suitable for the intended usage, payment/refund handling, and professional Dutch/EU legal review. No paid service has been purchased or activated.

GoWhen is a Netherlands-first weather decision website. It recommends the best hourly window for walking, cycling, running, visiting a terrace or beach, and drying laundry outdoors.

## Run locally

Serve this folder with any static web server. For example:

```powershell
python -m http.server 8080 --directory gowhen
```

Then open `http://localhost:8080`.

## Prototype constraints

- The first version uses Open-Meteo's open-access endpoints for prototyping.
- Obtain an appropriate commercial weather-data licence before monetized public operation.
- No user accounts, tracking, advertising, purchases, or paid services are included.
- Recommendations are convenience guidance and are not official weather warnings.
