const form = document.querySelector('#plannerForm');
const cityInput = document.querySelector('#cityInput');
const suggestions = document.querySelector('#suggestions');
const statusEl = document.querySelector('#formStatus');
const submitButton = form.querySelector('.primary-button');
let selectedPlace = { name: 'The Hague', latitude: 52.0767, longitude: 4.2986, country_code: 'NL' };
let searchTimer;
let locationWatcher = null;
let lastTrackedPosition = null;
let language = localStorage.getItem('gowhen-language') || (navigator.language?.toLowerCase().startsWith('hu') ? 'hu' : navigator.language?.toLowerCase().startsWith('nl') ? 'nl' : 'en');
let visitorCountryCode = Intl.DateTimeFormat().resolvedOptions().timeZone === 'Europe/Budapest' || navigator.language?.toLowerCase().startsWith('hu') ? 'HU' : 'NL';
let profile = JSON.parse(localStorage.getItem('gowhen-profile') || 'null');
let latestRecommendation = null;
let latestWeeklySessions = [];
let busyCalendarEvents = [];

const activityProfiles = {
  walk: { label: 'walk', met: 3.5, idealTemp: 17, tempRange: 14, maxWind: 34, rainWeight: 1.25, windWeight: .55 },
  dog: { label: 'dog walk', met: 3.0, idealTemp: 16, tempRange: 15, maxWind: 32, rainWeight: 1.2, windWeight: .5 },
  cycle: { label: 'ride', met: 6.8, idealTemp: 17, tempRange: 13, maxWind: 25, rainWeight: 1.35, windWeight: 1.15 },
  run: { label: 'run', met: 9.8, idealTemp: 13, tempRange: 12, maxWind: 30, rainWeight: .85, windWeight: .65 },
  terrace: { label: 'terrace visit', met: 1.5, idealTemp: 21, tempRange: 11, maxWind: 23, rainWeight: 1.45, windWeight: .8 },
  beach: { label: 'beach visit', met: 3.0, idealTemp: 25, tempRange: 13, maxWind: 28, rainWeight: 1.3, windWeight: .7 },
  laundry: { label: 'outdoor drying', met: 3.0, idealTemp: 21, tempRange: 18, maxWind: 35, rainWeight: 1.8, windWeight: -.15 },
  custom: { label: 'outdoor activity', met: 4.5, idealTemp: 17, tempRange: 15, maxWind: 30, rainWeight: 1.1, windWeight: .6 },
};

const translations = {
  en: {
    eyebrow: 'The weather, made useful', heroLine: 'Find your best', heroEmphasis: 'moment outside.', heroCopy: 'Tell us what you want to do. GoWhen checks every hour and finds the weather window that fits.',
    whereLabel: 'Where are you?', cityPlaceholder: 'Enter a city', planningLabel: 'What are you planning?', walk: 'Walk', dog: 'Dog walk', cycle: 'Cycle', run: 'Run', terrace: 'Terrace', beach: 'Beach', laundry: 'Laundry', dayLabel: 'Which day?', today: 'Today', tomorrow: 'Tomorrow', twoDays: 'In two days', durationLabel: 'How long?', minutes: 'minutes', weightLabel: 'Your weight', findButton: 'Find my moment', currentLocation: 'Current location', locating: 'Following your location…', locationError: 'We could not access your location. Enter a Dutch city instead.', checking: 'Checking every 15 minutes…', serviceError: 'The weather service is temporarily unavailable. Please try again.', chooseCity: 'Choose a Dutch city from the suggestions.', recommendation: 'Your recommendation', clearestWindow: 'Your clearest window', fit: 'fit', rain: 'Rain', rainShort: 'rain', temperature: 'Temperature', wind: 'Wind', calories: 'Calories', rankedMoments: 'Other suitable moments', rankedHint: 'Ranked for your activity', option: 'Option', excellent: 'Excellent conditions for your {activity}: dry, comfortable and well-timed.', good: 'This is the most comfortable window for your {activity}, with only minor compromises.', wet: 'This is your least-wet option, but keep rain protection nearby.', windy: 'The best available window, although it may still feel windy.', mixed: "Conditions are mixed, but this is the day's best available window.", dayLooks: 'How the day looks', benefitOneTitle: 'Less forecast, more decision.', benefitOneCopy: 'No weather charts to decode. Just the most suitable hours for your plan.', benefitTwoTitle: 'Built for Dutch weather.', benefitTwoCopy: 'Rain, wind and temperature are weighed differently for every activity.', benefitThreeTitle: 'Every city, one simple answer.', benefitThreeCopy: 'Start in the Netherlands and find your moment wherever you are.', footerLine: 'Make more of the weather.', footerStatus: 'Netherlands launch · Prototype', sourceNote: 'Weather data by Open-Meteo. Recommendations and calories are estimates, not safety or medical advice.'
  },
  nl: {
    eyebrow: 'Het weer, maar dan bruikbaar', heroLine: 'Vind jouw beste', heroEmphasis: 'moment buiten.', heroCopy: 'Vertel wat je wilt doen. GoWhen controleert ieder uur en vindt het weermoment dat past.',
    whereLabel: 'Waar ben je?', cityPlaceholder: 'Vul een plaats in', planningLabel: 'Wat ben je van plan?', walk: 'Wandelen', dog: 'Hond uitlaten', cycle: 'Fietsen', run: 'Hardlopen', terrace: 'Terras', beach: 'Strand', laundry: 'Was drogen', dayLabel: 'Welke dag?', today: 'Vandaag', tomorrow: 'Morgen', twoDays: 'Overmorgen', durationLabel: 'Hoe lang?', minutes: 'minuten', weightLabel: 'Jouw gewicht', findButton: 'Vind mijn moment', currentLocation: 'Huidige locatie', locating: 'Je locatie wordt gevolgd…', locationError: 'We kregen geen toegang tot je locatie. Vul een Nederlandse plaats in.', checking: 'Iedere 15 minuten wordt gecontroleerd…', serviceError: 'De weerdienst is tijdelijk niet beschikbaar. Probeer het opnieuw.', chooseCity: 'Kies een Nederlandse plaats uit de suggesties.', recommendation: 'Jouw advies', clearestWindow: 'Jouw beste weermoment', fit: 'match', rain: 'Regen', rainShort: 'regen', temperature: 'Temperatuur', wind: 'Wind', calories: 'Calorieën', rankedMoments: 'Andere geschikte momenten', rankedHint: 'Gerangschikt voor jouw activiteit', option: 'Optie', excellent: 'Uitstekende omstandigheden voor {activity}: droog, aangenaam en goed getimed.', good: 'Dit is het aangenaamste moment voor {activity}, met slechts kleine minpunten.', wet: 'Dit is de minst natte optie, maar houd regenkleding bij de hand.', windy: 'Dit is het beste moment, al kan het nog steeds winderig aanvoelen.', mixed: 'De omstandigheden zijn wisselend, maar dit is het beste beschikbare moment.', dayLooks: 'Zo ziet de dag eruit', benefitOneTitle: 'Minder voorspelling, meer beslissing.', benefitOneCopy: 'Geen weerkaarten om te ontcijferen. Alleen de geschiktste uren voor jouw plan.', benefitTwoTitle: 'Gemaakt voor Nederlands weer.', benefitTwoCopy: 'Regen, wind en temperatuur tellen voor iedere activiteit anders mee.', benefitThreeTitle: 'Iedere plaats, één simpel antwoord.', benefitThreeCopy: 'Begin in Nederland en vind jouw moment, waar je ook bent.', footerLine: 'Haal meer uit het weer.', footerStatus: 'Lancering Nederland · Prototype', sourceNote: 'Weerdata van Open-Meteo. Adviezen en calorieën zijn schattingen, geen veiligheids- of medisch advies.'
  }
};

Object.assign(translations.en, { myProfile: 'My profile', somethingElse: 'Something else', describePlan: 'What do you want to do outside?', customPlaceholder: 'For example: gardening', intensity: 'Intensity', light: 'Light', moderate: 'Moderate', vigorous: 'Vigorous', describeActivity: 'Describe what you want to do outside first.', privacy: 'Privacy', terms: 'Terms', deviceProfile: 'Private device profile', profileNote: 'Saved only in this browser. GoWhen uses your weight for calorie estimates.', name: 'Name', email: 'Email', sex: 'Sex', choose: 'Choose', female: 'Female', male: 'Male', other: 'Other / prefer not to say', age: 'Age', weightKg: 'Weight (kg)', heightCm: 'Height (cm)', consent: 'I agree that this information is stored on this device and have read the Privacy Notice.', deleteProfile: 'Delete profile', saveProfile: 'Save profile' });
Object.assign(translations.nl, { myProfile: 'Mijn profiel', somethingElse: 'Iets anders', describePlan: 'Wat wil je buiten doen?', customPlaceholder: 'Bijvoorbeeld: tuinieren', intensity: 'Intensiteit', light: 'Licht', moderate: 'Gemiddeld', vigorous: 'Intensief', describeActivity: 'Beschrijf eerst wat je buiten wilt doen.', privacy: 'Privacy', terms: 'Voorwaarden', deviceProfile: 'Privé apparaatprofiel', profileNote: 'Alleen opgeslagen in deze browser. GoWhen gebruikt je gewicht voor de calorieschatting.', name: 'Naam', email: 'E-mail', sex: 'Geslacht', choose: 'Kies', female: 'Vrouw', male: 'Man', other: 'Anders / zeg ik liever niet', age: 'Leeftijd', weightKg: 'Gewicht (kg)', heightCm: 'Lengte (cm)', consent: 'Ik ga ermee akkoord dat deze informatie op dit apparaat wordt opgeslagen en heb de privacyverklaring gelezen.', deleteProfile: 'Profiel verwijderen', saveProfile: 'Profiel opslaan' });
translations.hu = { ...translations.en, eyebrow: 'Az időjárás, használhatóan', heroLine: 'Találd meg a legjobb', heroEmphasis: 'szabadtéri időpontot.', heroCopy: 'Mondd el, mit szeretnél csinálni. A GoWhen megkeresi a legmegfelelőbb időjárási időablakot.', whereLabel: 'Hol vagy?', cityPlaceholder: 'Adj meg egy várost', planningLabel: 'Mit tervezel?', walk: 'Séta', dog: 'Kutyasétáltatás', cycle: 'Kerékpározás', run: 'Futás', terrace: 'Terasz', beach: 'Strand', laundry: 'Ruhaszárítás', somethingElse: 'Valami más', describePlan: 'Mit szeretnél kint csinálni?', customPlaceholder: 'Például: kertészkedés', intensity: 'Intenzitás', light: 'Könnyű', moderate: 'Közepes', vigorous: 'Intenzív', dayLabel: 'Melyik nap?', today: 'Ma', tomorrow: 'Holnap', twoDays: 'Két nap múlva', durationLabel: 'Mennyi ideig?', minutes: 'perc', weightLabel: 'Testsúlyod', findButton: 'Időpont keresése', currentLocation: 'Jelenlegi hely', locating: 'Helyzet követése…', locationError: 'Nem sikerült elérni a helyzetedet. Adj meg egy várost.', chooseCity: 'Válassz egy várost a javaslatok közül.', recommendation: 'Ajánlásod', calories: 'Kalória', rankedMoments: 'Más megfelelő időpontok', dayLooks: 'Így alakul a nap', myProfile: 'Profilom', privacy: 'Adatvédelem', terms: 'Feltételek', footerLine: 'Hozd ki a legtöbbet az időjárásból.', footerStatus: 'Nemzetközi prototípus' };
Object.assign(translations.en, { whatToWear: 'What to wear', outfitLocked: 'Unlock activity-specific clothing advice for the recommended weather window.', unlockPlus: 'Unlock with Plus', dressForWeather: 'Dress for the weather', plusDescription: 'Get clothing advice matched to your activity, duration, temperature, rain, wind and sun.', perMonth: 'per month', paymentsNotActive: 'Payments are not active in this prototype yet.', comingSoon: 'Coming soon' });
Object.assign(translations.nl, { whatToWear: 'Wat trek je aan?', outfitLocked: 'Ontgrendel kledingadvies voor jouw activiteit en aanbevolen weermoment.', unlockPlus: 'Ontgrendel met Plus', dressForWeather: 'Kleed je op het weer', plusDescription: 'Krijg kledingadvies afgestemd op activiteit, duur, temperatuur, regen, wind en zon.', perMonth: 'per maand', paymentsNotActive: 'Betalingen zijn nog niet actief in dit prototype.', comingSoon: 'Binnenkort beschikbaar' });
Object.assign(translations.hu, { whatToWear: 'Mit vegyél fel?', outfitLocked: 'Oldd fel az adott tevékenységhez és időjáráshoz illő öltözködési tanácsot.', unlockPlus: 'Feloldás Plusszal', dressForWeather: 'Öltözz az időjáráshoz', plusDescription: 'Öltözködési tanács a tevékenység, időtartam, hőmérséklet, eső, szél és napsütés alapján.', perMonth: 'havonta', paymentsNotActive: 'A fizetés még nem aktív ebben a prototípusban.', comingSoon: 'Hamarosan' });
Object.assign(translations.en, { weeklyPlanner: 'Plan your week', weeklyIntro: 'Choose how often you want to go out. GoWhen plans the best sessions and totals your calories.', activity: 'Activity', timesPerWeek: 'Times per week', durationEach: 'Duration each', createWeeklyPlan: 'Create weekly plan', weeklyCalories: 'Estimated weekly calories', session: 'Session' });
Object.assign(translations.nl, { weeklyPlanner: 'Plan je week', weeklyIntro: 'Kies hoe vaak je naar buiten wilt. GoWhen plant de beste momenten en telt je calorieën op.', activity: 'Activiteit', timesPerWeek: 'Keer per week', durationEach: 'Duur per keer', createWeeklyPlan: 'Maak weekplanning', weeklyCalories: 'Geschatte calorieën per week', session: 'Sessie' });
Object.assign(translations.hu, { weeklyPlanner: 'Tervezd meg a heted', weeklyIntro: 'Válaszd ki, milyen gyakran mennél ki. A GoWhen megtervezi a legjobb alkalmakat és összesíti a kalóriákat.', activity: 'Tevékenység', timesPerWeek: 'Alkalom hetente', durationEach: 'Időtartam', createWeeklyPlan: 'Heti terv készítése', weeklyCalories: 'Becsült heti kalória', session: 'Alkalom' });
Object.assign(translations.en, { addRecommendation: 'Add recommendation to your calendar', googleCalendar: 'Google Calendar', outlookApple: 'Outlook / Apple (.ics)', addWeeklyCalendar: 'Add all sessions to calendar' });
Object.assign(translations.nl, { addRecommendation: 'Voeg advies toe aan je agenda', googleCalendar: 'Google Agenda', outlookApple: 'Outlook / Apple (.ics)', addWeeklyCalendar: 'Voeg alle sessies toe aan agenda' });
Object.assign(translations.hu, { addRecommendation: 'Ajánlás hozzáadása a naptárhoz', googleCalendar: 'Google Naptár', outlookApple: 'Outlook / Apple (.ics)', addWeeklyCalendar: 'Összes alkalom hozzáadása a naptárhoz' });
Object.assign(translations.en, { routeRecommendation: 'Route recommendation', routeLocked: 'Unlock a route suggestion matched to your activity, available time and weather.', planMyRoute: 'Plan my route', routeLoop: 'loop route', routeSheltered: 'sheltered route', routeScenic: 'scenic route', routeFlat: 'comfortable route' });
Object.assign(translations.nl, { routeRecommendation: 'Routeadvies', routeLocked: 'Ontgrendel een route die past bij je activiteit, beschikbare tijd en het weer.', planMyRoute: 'Plan mijn route', routeLoop: 'rondwandeling', routeSheltered: 'beschutte route', routeScenic: 'mooie route', routeFlat: 'comfortabele route' });
Object.assign(translations.hu, { routeRecommendation: 'Útvonalajánló', routeLocked: 'Oldj fel egy útvonaljavaslatot a tevékenységed, időd és az időjárás alapján.', planMyRoute: 'Útvonal tervezése', routeLoop: 'körútvonal', routeSheltered: 'védett útvonal', routeScenic: 'látványos útvonal', routeFlat: 'kényelmes útvonal' });
Object.assign(translations.en, { routeRecommendation: 'Route and location recommendation', routeLocked: 'Unlock an activity-specific route and location suggestion matched to your available time and weather.' });
Object.assign(translations.nl, { routeRecommendation: 'Route- en locatieadvies', routeLocked: 'Ontgrendel een activiteitsspecifieke route en locatie die passen bij je beschikbare tijd en het weer.' });
Object.assign(translations.hu, { routeRecommendation: 'Útvonal- és helyszínajánló', routeLocked: 'Oldj fel egy tevékenységspecifikus útvonal- és helyszínjavaslatot a rendelkezésre álló időd és az időjárás alapján.' });
Object.assign(translations.en, { heroCopy: 'Tell us what you want to do and GoWhen finds the best weather window specifically for your location, with estimated calories. With Pro, it can also plan your full week around your calendar, with routes, clothing advice and friend invitations.' });
Object.assign(translations.nl, { heroCopy: 'Vertel wat je wilt doen en GoWhen vindt het beste weermoment specifiek voor jouw locatie, met geschatte calorieën. Met Pro kan het ook je volledige week rond je agenda plannen, met routes, kledingadvies en uitnodigingen voor vrienden.' });
Object.assign(translations.hu, { heroCopy: 'Mondd el, mit szeretnél csinálni, és a GoWhen kifejezetten a helyszínedhez találja meg a legjobb időjárási időablakot, becsült kalóriaértékkel. A Pro verzióval az egész hetedet is megtervezheti a naptárad köré, útvonalakkal, öltözködési tanáccsal és baráti meghívókkal.' });
Object.assign(translations.en, { inviteFriends: 'Invite friends to this activity', moreShare: 'More…', copyInvite: 'Copy invite', inviteCopied: 'Friend invitation copied.', inviteText: '{name} has created a {activity} activity in {place} for {date} at {time} and invites you to join {pronoun}. GoWhen weather fit: {score}%. Created by GoWhen: {url}', anonymousFriend: 'A friend' });
Object.assign(translations.nl, { inviteFriends: 'Nodig vrienden uit voor deze activiteit', moreShare: 'Meer…', copyInvite: 'Kopieer uitnodiging', inviteCopied: 'Uitnodiging voor vrienden gekopieerd.', inviteText: '{name} heeft een activiteit aangemaakt: {activity} in {place} op {date} om {time}, en nodigt je uit om mee te gaan. GoWhen-weerscore: {score}%. Gemaakt met GoWhen: {url}', anonymousFriend: 'Een vriend' });
Object.assign(translations.hu, { inviteFriends: 'Hívd meg barátaidat erre a programra', moreShare: 'Továbbiak…', copyInvite: 'Meghívó másolása', inviteCopied: 'Baráti meghívó kimásolva.', inviteText: '{name} létrehozott egy programot: {activity}, helyszín: {place}, időpont: {date}, {time}, és meghívott, hogy csatlakozz. GoWhen időjárási érték: {score}%. A GoWhennel készült: {url}', anonymousFriend: 'Egy barát' });
Object.assign(translations.hu, {
  terrace: 'Teraszozás', beach: 'Strandolás', laundry: 'Ruhaszárítás',
  describeActivity: 'Először írd le, mit szeretnél a szabadban csinálni.',
  checking: 'Ellenőrzés 15 percenként…', serviceError: 'Az időjárási szolgáltatás átmenetileg nem érhető el. Próbáld újra.',
  clearestWindow: 'A legjobb időjárási időablakod', fit: 'megfelelés', rain: 'Eső', rainShort: 'eső', temperature: 'Hőmérséklet', wind: 'Szél',
  rankedHint: 'A tevékenységedhez rangsorolva', option: 'Lehetőség',
  excellent: 'Kiváló körülmények ehhez: {activity} – száraz, kellemes és jól időzített.',
  good: 'Ez a legkényelmesebb időablak ehhez: {activity}, csak kisebb kompromisszumokkal.',
  wet: 'Ez a legkevésbé esős lehetőség, de legyen nálad esővédelem.',
  windy: 'Ez a legjobb elérhető időablak, bár még szeles lehet.',
  mixed: 'Az időjárás változékony, de ez a nap legjobb elérhető időablaka.',
  benefitOneTitle: 'Kevesebb előrejelzés, jobb döntés.', benefitOneCopy: 'Nem kell időjárási grafikonokat értelmezned. Csak a tervedhez legalkalmasabb időpontokat mutatjuk.',
  benefitTwoTitle: 'A helyi időjárásra tervezve.', benefitTwoCopy: 'Az esőt, a szelet és a hőmérsékletet minden tevékenységnél másképp értékeljük.',
  benefitThreeTitle: 'Minden városban egy egyszerű válasz.', benefitThreeCopy: 'Találd meg a legjobb időpontot, bárhol is vagy.',
  sourceNote: 'Időjárási adatok: Open-Meteo. Az ajánlások és kalóriaértékek becslések, nem minősülnek biztonsági vagy orvosi tanácsnak.',
  deviceProfile: 'Privát eszközprofil', profileNote: 'Csak ebben a böngészőben tároljuk. A GoWhen a testsúlyodat a kalóriabecsléshez használja.',
  name: 'Név', email: 'E-mail', sex: 'Nem', choose: 'Válassz', female: 'Nő', male: 'Férfi', other: 'Egyéb / nem szeretném megadni',
  age: 'Életkor', weightKg: 'Testsúly (kg)', heightCm: 'Magasság (cm)',
  consent: 'Hozzájárulok, hogy ezeket az adatokat ezen az eszközön tárolják, és elolvastam az adatvédelmi tájékoztatót.',
  deleteProfile: 'Profil törlése', saveProfile: 'Profil mentése'
});
Object.assign(translations.en, { membershipEyebrow: 'Choose your membership', membershipTitle: 'Start free. Upgrade when it helps.', forever: 'forever', freeFeatureOne: 'Best daily weather windows', freeFeatureTwo: 'Calories and suitable moments', freeFeatureThree: 'Invites for friends and calendar events', currentPlan: 'Current plan', plusFeatureOne: 'Personalized clothing advice', plusFeatureTwo: 'Weather-aware route suggestions', plusFeatureThree: 'Everything in Free', preview: 'Preview', plusPreview: 'Warm and rainy? Wear a light breathable top and take a waterproof layer. Choose a sheltered 4.5 km loop.', choosePlus: 'Choose Plus', proFeatureOne: 'Full seven-day activity planner', proFeatureTwo: 'Weekly calories and clothing per session', proFeatureThree: 'All Plus features and calendar export', proPreview: 'Plan three dog walks, see the best three windows, total calories and add every session to your calendar.', choosePro: 'Choose Pro', chooseMembership: 'Choose your membership', membershipDialogCopy: 'Plus adds clothing and routes. Pro adds the complete weekly planner and includes every Plus feature.' });
Object.assign(translations.nl, { membershipEyebrow: 'Kies je abonnement', membershipTitle: 'Begin gratis. Upgrade wanneer het helpt.', forever: 'altijd gratis', freeFeatureOne: 'Beste dagelijkse weermomenten', freeFeatureTwo: 'Calorieën en geschikte momenten', freeFeatureThree: 'Uitnodigingen en losse agenda-items', currentPlan: 'Huidig abonnement', plusFeatureOne: 'Persoonlijk kledingadvies', plusFeatureTwo: 'Routeadvies op basis van het weer', plusFeatureThree: 'Alles van Free', preview: 'Voorbeeld', plusPreview: 'Warm en regenachtig? Draag een licht ademend shirt en neem een waterdichte laag mee. Kies een beschutte ronde van 4,5 km.', choosePlus: 'Kies Plus', proFeatureOne: 'Volledige zevendaagse activiteitenplanner', proFeatureTwo: 'Weekcalorieën en kledingadvies per sessie', proFeatureThree: 'Alle Plus-functies en agenda-export', proPreview: 'Plan drie hondenwandelingen, bekijk de beste drie momenten, tel calorieën op en zet alle sessies in je agenda.', choosePro: 'Kies Pro', chooseMembership: 'Kies je abonnement', membershipDialogCopy: 'Plus voegt kleding- en routeadvies toe. Pro voegt de volledige weekplanner toe en bevat alle Plus-functies.' });
Object.assign(translations.hu, { membershipEyebrow: 'Válassz tagságot', membershipTitle: 'Kezdd ingyen. Válts magasabb csomagra, amikor hasznos.', forever: 'örökre', freeFeatureOne: 'Tevékenységedre szabott legjobb időjárási időablakok', freeFeatureTwo: 'Elégetett kilokalóriák és megfelelő időpontok', freeFeatureThree: 'Meghívók barátok részére', currentPlan: 'Jelenlegi csomag', plusFeatureOne: 'Személyre szabott öltözködési tanács', plusFeatureTwo: 'Időjárás-alapú útvonaljavaslatok', plusFeatureThree: 'Minden Free funkció', preview: 'Előnézet', plusPreview: 'Meleg és esős? Viselj könnyű, légáteresztő felsőt, és vigyél vízálló réteget. Válassz egy védett, 4,5 km-es körútvonalat.', choosePlus: 'Plus választása', proFeatureOne: 'Teljes hétnapos tevékenységtervező', proFeatureTwo: 'Heti kalória és öltözködési tanács alkalmanként', proFeatureThree: 'Minden Plus funkció és naptárexport', proPreview: 'Tervezz három kutyasétát, lásd a három legjobb időablakot, az összes kalóriát, és add az alkalmakat a naptáradhoz.', choosePro: 'Pro választása', chooseMembership: 'Válassz tagságot', membershipDialogCopy: 'A Plus öltözködési és útvonalajánlást ad. A Pro teljes heti tervezőt kínál, és minden Plus funkciót tartalmaz.' });
Object.assign(translations.en, { register: 'Register' });
Object.assign(translations.nl, { register: 'Registreren' });
Object.assign(translations.hu, { register: 'Regisztráció', plusPreview: 'Példa: Kerékpározz 4,5 km-t a Myrtle Road útvonalon 18:30-kor. Viselj könnyű, légáteresztő felsőt, és hívd meg Emmát.', proPreview: 'Tervezz három kutyasétát, lásd a legjobb időablakokat és kalóriákat, add az alkalmakat a naptáradhoz, és hívd meg a barátaidat.' });
Object.assign(translations.en, { plusPreview: 'Example: Cycle 4.5 km via Myrtle Road at 18:30. Wear a light breathable top and invite Emma to join.', proPreview: 'Plan three dog walks, see the best windows and calories, add every session to your calendar and invite friends to join.' });
Object.assign(translations.nl, { plusPreview: 'Voorbeeld: fiets om 18:30 uur 4,5 km via Myrtle Road. Draag een licht ademend shirt en nodig Emma uit om mee te gaan.', proPreview: 'Plan drie hondenwandelingen, bekijk de beste momenten en calorieën, zet alle sessies in je agenda en nodig vrienden uit.' });
Object.assign(translations.en, { healthResponsibility: 'If you have a medical condition, injury or health concern, you are responsible for deciding whether an activity is suitable for you. Consult a qualified healthcare professional when needed and stop if you feel unwell.' });
Object.assign(translations.nl, { healthResponsibility: 'Als je een medische aandoening, blessure of gezondheidsklacht hebt, ben je zelf verantwoordelijk voor de beslissing of een activiteit geschikt is. Raadpleeg zo nodig een gekwalificeerde zorgverlener en stop wanneer je je onwel voelt.' });
Object.assign(translations.hu, { healthResponsibility: 'Ha egészségügyi problémád, sérülésed vagy betegséged van, a te felelősséged eldönteni, hogy az adott tevékenység megfelelő-e számodra. Szükség esetén kérd képzett egészségügyi szakember tanácsát, és hagyd abba, ha rosszul érzed magad.' });
Object.assign(translations.en, { syncCalendar: 'Synchronize your calendar', syncCalendarCopy: 'Import existing appointments so GoWhen only recommends weather windows when you are free.', importCalendar: 'Import calendar (.ics)', connectGoogleOutlook: 'Connect Google or Outlook', calendarImported: '{count} appointments imported. Busy times will be excluded.', calendarEmpty: 'No appointments were found in this calendar.', liveSyncNeedsSetup: 'Live calendar synchronization requires the commercial account connection.' });
Object.assign(translations.nl, { syncCalendar: 'Synchroniseer je agenda', syncCalendarCopy: 'Importeer bestaande afspraken zodat GoWhen alleen weermomenten adviseert wanneer je vrij bent.', importCalendar: 'Importeer agenda (.ics)', connectGoogleOutlook: 'Koppel Google of Outlook', calendarImported: '{count} afspraken geïmporteerd. Bezette tijden worden uitgesloten.', calendarEmpty: 'Geen afspraken gevonden in deze agenda.', liveSyncNeedsSetup: 'Live agendasynchronisatie vereist de commerciële accountkoppeling.' });
Object.assign(translations.hu, { syncCalendar: 'Naptár szinkronizálása', syncCalendarCopy: 'Importáld a meglévő találkozókat, hogy a GoWhen csak akkor ajánljon időjárási időablakot, amikor szabad vagy.', importCalendar: 'Naptár importálása (.ics)', connectGoogleOutlook: 'Google vagy Outlook csatlakoztatása', calendarImported: '{count} találkozó importálva. A foglalt időpontokat kizárjuk.', calendarEmpty: 'Ebben a naptárban nem található találkozó.', liveSyncNeedsSetup: 'Az élő naptárszinkronizáláshoz kereskedelmi fiókkapcsolat szükséges.' });
Object.assign(translations.en, { affiliateLabel: 'Advertisement · affiliate preview', partnerComingSoon: 'Partner offer coming soon', affiliateDisclosure: 'GoWhen may earn a commission from qualifying purchases at no extra cost to you.', adConsentTitle: 'Advertising preference', adConsentCopy: 'Allow activity history on this device for personalized affiliate advertisements. Free still works if you decline.', contextualOnly: 'Current activity only', allowPersonalAds: 'Allow personalized ads' });
Object.assign(translations.nl, { affiliateLabel: 'Advertentie · affiliatevoorbeeld', partnerComingSoon: 'Partneraanbieding binnenkort', affiliateDisclosure: 'GoWhen kan commissie ontvangen, zonder extra kosten voor jou.', adConsentTitle: 'Advertentievoorkeur', adConsentCopy: 'Sta activiteitengeschiedenis op dit apparaat toe voor gepersonaliseerde affiliate-advertenties. Free werkt ook als je weigert.', contextualOnly: 'Alleen huidige activiteit', allowPersonalAds: 'Gepersonaliseerde advertenties toestaan' });
Object.assign(translations.hu, { affiliateLabel: 'Hirdetés · affiliate előnézet', partnerComingSoon: 'Partnerajánlat hamarosan', affiliateDisclosure: 'A GoWhen jutalékot kaphat, számodra többletköltség nélkül.', adConsentTitle: 'Hirdetési beállítás', adConsentCopy: 'Engedélyezd a tevékenységelőzményeket ezen az eszközön a személyre szabott affiliate hirdetésekhez. A Free elutasítás esetén is működik.', contextualOnly: 'Csak a jelenlegi tevékenység', allowPersonalAds: 'Személyre szabott hirdetések engedélyezése' });
Object.assign(translations.en, { proFeatureThree: 'All Plus features, calendar sync and export' });
Object.assign(translations.nl, { proFeatureThree: 'Alle Plus-functies, agendasynchronisatie en export' });
Object.assign(translations.hu, { proFeatureThree: 'Minden Plus funkció, naptárszinkronizálás és export' });

applyLanguage(language);
setupProfile();
setupPlus();
setupWeeklyPlanner();
setupCalendarExports();
setupCalendarAvailability();
setupAffiliateAds();
setupShareActions();
document.querySelector('#unlockRoute').addEventListener('click', () => document.querySelector('#plusDialog').showModal());
document.querySelector('#languageToggle').addEventListener('change', event => applyLanguage(event.target.value));

document.querySelectorAll('.activity input').forEach(input => input.addEventListener('change', () => {
  document.querySelectorAll('.activity').forEach(x => x.classList.toggle('active', x.contains(input) && input.checked));
  document.querySelector('#customPlan').hidden = input.value !== 'custom';
}));

cityInput.addEventListener('input', () => {
  clearTimeout(searchTimer);
  if (cityInput.value.trim().length < 2) { suggestions.hidden = true; return; }
  searchTimer = setTimeout(() => searchCities(cityInput.value.trim()), 280);
});

async function searchCities(query) {
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=${language}&format=json`);
    const data = await response.json();
    const results = data.results || [];
    suggestions.innerHTML = results.map((item, index) => `<button class="suggestion" type="button" data-index="${index}">${item.name}${item.admin1 ? `, ${item.admin1}` : ''}</button>`).join('');
    suggestions.hidden = !results.length;
    [...suggestions.children].forEach((button, index) => button.addEventListener('click', () => {
      const item = results[index];
      selectedPlace = item;
      setVisitorCountry(item.country_code);
      cityInput.value = item.name;
      document.querySelector('#headerLocation').textContent = item.name;
      suggestions.hidden = true;
    }));
  } catch { suggestions.hidden = true; }
}

document.addEventListener('click', event => { if (!event.target.closest('.location-field')) suggestions.hidden = true; });
document.querySelector('#locationButton').addEventListener('click', () => cityInput.focus());
document.querySelector('#detectButton').addEventListener('click', startLocationTracking);

if ('permissions' in navigator) {
  navigator.permissions.query({ name: 'geolocation' }).then(permission => {
    if (permission.state !== 'denied') startLocationTracking();
    permission.addEventListener('change', () => { if (permission.state === 'granted') startLocationTracking(); });
  }).catch(() => {});
}

function startLocationTracking() {
  if (!navigator.geolocation) return setStatus('Location is not available in this browser.');
  if (locationWatcher !== null) navigator.geolocation.clearWatch(locationWatcher);
  setStatus(t('locating'), false);
  locationWatcher = navigator.geolocation.watchPosition(updateTrackedLocation, () => {
    document.querySelector('#trackingDot').classList.remove('active');
    setStatus(t('locationError'));
  }, { enableHighAccuracy: false, maximumAge: 120000, timeout: 12000 });
}

async function updateTrackedLocation(position) {
  const next = { latitude: position.coords.latitude, longitude: position.coords.longitude };
  if (lastTrackedPosition && distanceKm(lastTrackedPosition, next) < .25) return;
  lastTrackedPosition = next;
  const fallbackName = t('currentLocation');
  selectedPlace = { ...next, name: fallbackName };
  cityInput.value = fallbackName;
  document.querySelector('#headerLocation').textContent = fallbackName;
  document.querySelector('#trackingDot').classList.add('active');
  setStatus('');
  const place = await reverseLookup(next);
  if (!place) return;
  selectedPlace = { ...next, name: place.name, country_code: place.country_code };
  cityInput.value = place.name;
  document.querySelector('#headerLocation').textContent = place.name;
  if (place.country_code) setVisitorCountry(place.country_code);
}

async function reverseLookup(place) {
  try {
    const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${place.latitude}&longitude=${place.longitude}&localityLanguage=${language}`);
    if (!response.ok) return null;
    const data = await response.json();
    const name = data.city || data.locality || data.principalSubdivision;
    return name ? { name, country_code: data.countryCode || '' } : null;
  } catch { return null; }
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (cityInput.value !== selectedPlace.name) {
    const place = await resolveCity(cityInput.value);
    if (!place) return setStatus(t('chooseCity'));
    selectedPlace = place;
  }
  submitButton.disabled = true;
  setStatus(t('checking'), false);
  try {
    const dayOffset = Number(document.querySelector('#daySelect').value);
    const activity = form.elements.activity.value;
    if (activity === 'custom' && !document.querySelector('#customActivity').value.trim()) { setStatus(t('describeActivity')); return; }
    configureCustomActivity(activity);
    const forecast = await fetchForecast(selectedPlace.latitude, selectedPlace.longitude);
    const durationMinutes = normalizeDuration();
    const weight = normalizeWeight();
    const results = calculateBestWindows(forecast, dayOffset, activity, durationMinutes);
    renderResult(results, forecast, dayOffset, activity, durationMinutes, weight);
    setStatus('');
  } catch (error) {
    setStatus(t('serviceError'));
  } finally { submitButton.disabled = false; }
});

async function resolveCity(name) {
  try {
    const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=${language}&format=json`);
    const data = await response.json();
    const found = data.results?.[0] || null;
    if (found?.country_code) setVisitorCountry(found.country_code);
    return found;
  } catch { return null; }
}

async function fetchForecast(latitude, longitude) {
  const fields = 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m';
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&hourly=${fields}&minutely_15=${fields}&timezone=auto&forecast_days=8`;
  const response = await fetch(url);
  if (!response.ok) throw new Error('Forecast unavailable');
  return response.json();
}

function calculateBestWindows(data, dayOffset, activityKey, durationMinutes) {
  const p = activityProfiles[activityKey];
  const durationHours = durationMinutes / 60;
  const durationSlots = durationMinutes / 15;
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + dayOffset);
  const day = localDateKey(targetDate);
  const candidates = [];
  const h = data.minutely_15;
  for (let i = 0; i < h.time.length - durationSlots + 1; i++) {
    if (!h.time[i].startsWith(day)) continue;
    const hour = Number(h.time[i].slice(11, 13)) + Number(h.time[i].slice(14, 16)) / 60;
    if (hour < 7 || hour + durationHours > 22) continue;
    const indexes = Array.from({ length: durationSlots }, (_, n) => i + n);
    const candidateStart = new Date(h.time[i]);
    const candidateEnd = new Date(addMinutes(h.time[i], durationMinutes));
    if (busyCalendarEvents.some(event => candidateStart < event.end && candidateEnd > event.start)) continue;
    const temp = average(indexes.map(x => h.temperature_2m[x]));
    const rain = Math.max(...indexes.map(x => h.precipitation_probability[x] ?? 0));
    const wind = average(indexes.map(x => h.wind_speed_10m[x]));
    const precip = indexes.reduce((sum, x) => sum + (h.precipitation[x] || 0), 0);
    const tempPenalty = Math.min(36, Math.abs(temp - p.idealTemp) / p.tempRange * 36);
    const rainPenalty = Math.min(52, rain * .52 * p.rainWeight + precip * 8);
    const windOver = Math.max(0, wind - 8);
    const windPenalty = p.windWeight < 0 ? -Math.min(9, wind * .3) : Math.min(32, windOver / Math.max(1, p.maxWind - 8) * 30 * p.windWeight);
    const daylightBonus = hour >= 10 && hour <= 17 ? 4 : 0;
    const score = Math.max(1, Math.min(99, Math.round(100 - tempPenalty - rainPenalty - windPenalty + daylightBonus)));
    candidates.push({ startIndex: i, endIndex: i + durationSlots, startTime: h.time[i], endTime: addMinutes(h.time[i], durationMinutes), hour, durationHours, temp, rain, wind, precip, score });
  }
  const ranked = [];
  for (const candidate of candidates.sort((a, b) => b.score - a.score)) {
    const overlaps = ranked.some(chosen => candidate.startIndex < chosen.endIndex && candidate.endIndex > chosen.startIndex);
    if (!overlaps) ranked.push(candidate);
    if (ranked.length === 4) break;
  }
  return ranked;
}

function renderResult(results, data, dayOffset, activityKey, durationMinutes, weight) {
  const result = results[0];
  if (!result) throw new Error('No result');
  const p = activityProfiles[activityKey];
  updateAffiliateAd(activityKey);
  const locale = language === 'nl' ? 'nl-NL' : language === 'hu' ? 'hu-HU' : 'en-GB';
  const dayNames = [t('today'), t('tomorrow'), new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(new Date(Date.now() + 2 * 86400000))];
  document.querySelector('#resultTitle').textContent = `${selectedPlace.name} · ${capitalize(translatedActivity(p.label))}`;
  document.querySelector('#resultDay').textContent = dayNames[dayOffset];
  selectMoment(result, data, dayOffset, activityKey, durationMinutes, weight);
  renderRankedMoments(results.slice(1), data, dayOffset, activityKey, durationMinutes, weight);
  const target = new Date(); target.setDate(target.getDate() + dayOffset);
  document.querySelector('#timelineDate').textContent = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(target);
  const section = document.querySelector('#resultsSection');
  section.hidden = false;
  setTimeout(() => section.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
}

function selectMoment(result, data, dayOffset, activityKey, durationMinutes, weight) {
  const p = activityProfiles[activityKey];
  latestRecommendation = { ...result, activity: activityKey, label: p.label, duration: durationMinutes };
  document.querySelector('#resultTime').textContent = `${timePart(result.startTime)}–${timePart(result.endTime)}`;
  document.querySelector('#resultSummary').textContent = summaryFor(result, p.label);
  document.querySelector('#rainMetric').textContent = `${Math.round(result.rain)}%`;
  document.querySelector('#tempMetric').textContent = `${Math.round(result.temp)}°`;
  document.querySelector('#windMetric').textContent = `${Math.round(result.wind)} km/h`;
  document.querySelector('#calorieMetric').textContent = `${estimateCalories(p.met, weight, durationMinutes)} kcal`;
  const outfit = document.querySelector('#outfitRecommendation');
  const hasPlus = localStorage.getItem('gowhen-plus') === 'active' || localStorage.getItem('gowhen-pro') === 'active';
  outfit.textContent = hasPlus ? clothingAdvice(result, activityKey) : t('outfitLocked');
  document.querySelector('#unlockOutfit').hidden = hasPlus;
  const route = document.querySelector('#routeRecommendation');
  route.textContent = hasPlus ? routeAdvice(result, activityKey, durationMinutes) : t('routeLocked');
  document.querySelector('#unlockRoute').hidden = hasPlus;
  document.querySelector('#scoreValue').textContent = result.score;
  document.querySelector('#scoreRing').style.setProperty('--score', `${result.score}%`);
  const target = new Date(); target.setDate(target.getDate() + dayOffset);
  renderTimeline(data, localDateKey(target), result);
}

function renderRankedMoments(results, data, dayOffset, activityKey, durationMinutes, weight) {
  const container = document.querySelector('#rankedMoments');
  container.innerHTML = results.map((result, index) => `
    <button type="button" class="rank-card" data-result-index="${index}">
      <div class="rank-topline"><span class="rank-number">${index + 2}</span><span class="rank-score">${result.score}% ${t('fit')}</span></div>
      <strong>${timePart(result.startTime)}–${timePart(result.endTime)}</strong>
      <p>${summaryFor(result, activityProfiles[activityKey].label)}</p>
    </button>`).join('');
  container.querySelectorAll('.rank-card').forEach(button => button.addEventListener('click', () => {
    container.querySelectorAll('.rank-card').forEach(card => card.classList.toggle('selected', card === button));
    selectMoment(results[Number(button.dataset.resultIndex)], data, dayOffset, activityKey, durationMinutes, weight);
    document.querySelector('.best-moment-card').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }));
}

function renderTimeline(data, dateKey, result) {
  const h = data.hourly;
  const entries = h.time.map((time, i) => ({ time, i })).filter(x => x.time.startsWith(dateKey) && Number(x.time.slice(11, 13)) >= 8 && Number(x.time.slice(11, 13)) <= 21);
  document.querySelector('#timeline').innerHTML = entries.map(({ time, i }) => {
    const hour = Number(time.slice(11, 13));
    const stamp = new Date(time).getTime();
    const best = stamp >= new Date(result.startTime).getTime() && stamp < new Date(result.endTime).getTime();
    return `<div class="hour ${best ? 'best' : ''}"><span>${pad(hour)}:00</span><div class="weather-symbol">${weatherSymbol(h.weather_code[i])}</div><strong>${Math.round(h.temperature_2m[i])}°</strong><small>${h.precipitation_probability[i] ?? 0}% ${t('rainShort')}</small></div>`;
  }).join('');
}

function summaryFor(result, label) {
  const activity = translatedActivity(label);
  if (result.score >= 85) return t('excellent').replace('{activity}', activity);
  if (result.score >= 68) return t('good').replace('{activity}', activity);
  if (result.rain > 55) return t('wet');
  if (result.wind > 30) return t('windy');
  return t('mixed');
}

function applyLanguage(nextLanguage) {
  language = nextLanguage;
  localStorage.setItem('gowhen-language', language);
  document.documentElement.lang = language;
  document.querySelector('#languageToggle').value = language;
  document.querySelectorAll('[data-i18n]').forEach(element => { element.textContent = t(element.dataset.i18n); });
  cityInput.placeholder = t('cityPlaceholder');
  document.querySelectorAll('[data-i18n-placeholder]').forEach(element => { element.placeholder = t(element.dataset.i18nPlaceholder); });
  updateProfileButton();
  updateCountryCopy();
}

function setVisitorCountry(code) {
  visitorCountryCode = code || visitorCountryCode;
  updateCountryCopy();
}

function updateCountryCopy() {
  const names = { NL: { en: 'the Netherlands', nl: 'Nederland', hu: 'Hollandia' }, HU: { en: 'Hungary', nl: 'Hongarije', hu: 'Magyarország' }, IN: { en: 'India', nl: 'India', hu: 'India' } };
  const country = names[visitorCountryCode]?.[language] || new Intl.DisplayNames([language], { type: 'region' }).of(visitorCountryCode);
  const title = document.querySelector('[data-i18n="benefitTwoTitle"]');
  const copy = document.querySelector('[data-i18n="benefitThreeCopy"]');
  if (language === 'nl') { title.textContent = `Gemaakt voor het weer in ${country}.`; copy.textContent = `Begin in ${country} en vind jouw moment, waar je ook bent.`; }
  else if (language === 'hu') { title.textContent = `${country} időjárására tervezve.`; copy.textContent = `Indulj ${country} területéről, és találd meg a legjobb időpontot, bárhol is vagy.`; }
  else { title.textContent = `Built for the weather in ${country}.`; copy.textContent = `Start in ${country} and find your moment wherever you are.`; }
}

function translatedActivity(label) {
  const map = { walk: 'walk', 'dog walk': 'dog', ride: 'cycle', run: 'run', 'terrace visit': 'terrace', 'beach visit': 'beach', 'outdoor drying': 'laundry' };
  return map[label] ? t(map[label]).toLowerCase() : label.toLowerCase();
}

function configureCustomActivity(activity) {
  if (activity !== 'custom') return;
  const intensity = document.querySelector('#customIntensity').value;
  activityProfiles.custom.label = document.querySelector('#customActivity').value.trim();
  activityProfiles.custom.met = { light: 2.5, moderate: 4.5, vigorous: 7.5 }[intensity];
}

function clothingAdvice(result, activityKey) {
  const active = ['run', 'cycle'].includes(activityKey);
  const advice = [];
  if (result.temp >= 27) advice.push(language === 'nl' ? 'Draag een lichtgekleurd, ademend T-shirt' : language === 'hu' ? 'Viselj világos, légáteresztő pólót' : 'Wear a light-coloured, breathable T-shirt');
  else if (result.temp >= 18) advice.push(language === 'nl' ? 'Kies lichte kleding' : language === 'hu' ? 'Válassz könnyű ruházatot' : 'Choose light clothing');
  else if (result.temp >= 10) advice.push(language === 'nl' ? 'Draag laagjes' : language === 'hu' ? 'Öltözz rétegesen' : 'Wear layers');
  else advice.push(language === 'nl' ? 'Draag warme, isolerende kleding' : language === 'hu' ? 'Viselj meleg, hőszigetelő ruhát' : 'Wear warm, insulating clothes');
  if (active && result.temp < 18) advice.push(language === 'nl' ? 'met een ademende buitenlaag' : language === 'hu' ? 'légáteresztő külső réteggel' : 'with a breathable outer layer');
  if (result.rain > 30) advice.push(language === 'nl' ? 'en neem een waterdichte jas mee' : language === 'hu' ? 'és vigyél vízálló kabátot' : 'and bring a waterproof jacket');
  if (result.wind > 25) advice.push(language === 'nl' ? 'plus een winddichte laag' : language === 'hu' ? 'valamint szélálló réteget' : 'plus a windproof layer');
  return `${advice.join(' ')}.`;
}

function routeAdvice(result, activityKey, durationMinutes) {
  const speed = { walk: 4.5, dog: 3.8, cycle: 16, run: 9, terrace: 3, beach: 3.5, laundry: 3, custom: 4 }[activityKey] || 4;
  const distance = Math.max(.5, speed * durationMinutes / 60);
  const style = result.wind > 25 || result.rain > 35 ? t('routeSheltered') : result.temp >= 15 && result.temp <= 25 ? t('routeScenic') : t('routeFlat');
  const activity = capitalize(translatedActivity(activityProfiles[activityKey].label));
  const routeTypes = {
    walk: { en: 'pedestrian paths and quiet streets', nl: 'voetpaden en rustige straten', hu: 'gyalogutak és csendes utcák' },
    dog: { en: 'dog-friendly paths with green space', nl: 'hondvriendelijke paden met groen', hu: 'kutyabarát, zöldterületi utak' },
    cycle: { en: 'bicycle tracks and cycling-friendly roads', nl: 'fietspaden en fietsvriendelijke wegen', hu: 'kerékpárutak és kerékpárosbarát utak' },
    run: { en: 'continuous pedestrian or running paths', nl: 'doorlopende voet- of hardlooppaden', hu: 'folyamatos gyalog- vagy futóutak' },
    beach: { en: 'safe beach-access paths', nl: 'veilige toegangswegen naar het strand', hu: 'biztonságos strandhoz vezető utak' }
  };
  const routeType = routeTypes[activityKey]?.[language] || (language === 'nl' ? 'geschikte openbare paden' : language === 'hu' ? 'megfelelő közutak' : 'suitable public paths');
  return language === 'nl' ? `${activity}: kies een ${style} van ongeveer ${distance.toFixed(1)} km via ${routeType}, startend en eindigend bij je locatie.` : language === 'hu' ? `${activity}: válassz körülbelül ${distance.toFixed(1)} km-es ${style} ${routeType} használatával, amely a helyzetednél kezdődik és végződik.` : `${activity}: choose a ${style} of about ${distance.toFixed(1)} km using ${routeType}, starting and ending near your location.`;
}

function setupPlus() {
  const dialog = document.querySelector('#plusDialog');
  document.querySelector('#unlockOutfit').addEventListener('click', () => dialog.showModal());
  document.querySelector('#closePlus').addEventListener('click', () => dialog.close());
  document.querySelector('#requestSubscription').addEventListener('click', () => { dialog.close(); setStatus(t('paymentsNotActive'), false); });
  document.querySelectorAll('.membership-button').forEach(button => button.addEventListener('click', () => {
    document.querySelector('#dialogTierBadge').textContent = `GoWhen ${button.dataset.tier === 'pro' ? 'Pro' : 'Plus'}`;
    dialog.showModal();
  }));
}

function setupWeeklyPlanner() {
  document.querySelector('#createWeeklyPlan').addEventListener('click', async () => {
    if (localStorage.getItem('gowhen-pro') !== 'active') return document.querySelector('#plusDialog').showModal();
    const button = document.querySelector('#createWeeklyPlan');
    button.disabled = true;
    try {
      const activity = document.querySelector('#weeklyActivity').value;
      const frequency = Math.max(1, Math.min(7, Number(document.querySelector('#weeklyFrequency').value || 3)));
      const duration = Math.max(15, Math.min(360, Math.round(Number(document.querySelector('#weeklyDuration').value || 45) / 15) * 15));
      const weight = normalizeWeight();
      const forecast = await fetchForecast(selectedPlace.latitude, selectedPlace.longitude);
      const candidates = [];
      for (let day = 0; day < 7; day++) {
        const best = calculateBestWindows(forecast, day, activity, duration)[0];
        if (best) candidates.push({ ...best, day });
      }
      const sessions = candidates.sort((a, b) => b.score - a.score).slice(0, frequency).sort((a, b) => a.day - b.day);
      renderWeeklyPlan(sessions, activity, duration, weight);
    } catch { setStatus(t('serviceError')); }
    finally { button.disabled = false; }
  });
}

function renderWeeklyPlan(sessions, activity, duration, weight) {
  const locale = language === 'nl' ? 'nl-NL' : language === 'hu' ? 'hu-HU' : 'en-GB';
  const caloriesEach = estimateCalories(activityProfiles[activity].met, weight, duration);
  const total = caloriesEach * sessions.length;
  latestWeeklySessions = sessions.map(item => ({ ...item, activity, label: activityProfiles[activity].label, duration }));
  const summary = document.querySelector('#weeklySummary');
  summary.innerHTML = `<div class="weekly-total">${t('weeklyCalories')}: ${total} kcal</div><div class="weekly-sessions">${sessions.map((item, index) => {
    const date = new Date(); date.setDate(date.getDate() + item.day);
    const day = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'short' }).format(date);
    return `<article class="weekly-session"><strong>${t('session')} ${index + 1} · ${capitalize(day)}</strong><span>${timePart(item.startTime)}–${timePart(item.endTime)} · ${item.score}% ${t('fit')}</span><small>${caloriesEach} kcal · ${clothingAdvice(item, activity)}</small></article>`;
  }).join('')}</div><div class="weekly-calendar"><button type="button" id="downloadWeeklyIcs">${t('addWeeklyCalendar')} (.ics)</button></div>`;
  document.querySelector('#downloadWeeklyIcs').addEventListener('click', () => downloadIcs(latestWeeklySessions, 'gowhen-weekly-plan.ics'));
  summary.hidden = false;
}

function setupCalendarExports() {
  document.querySelector('#downloadRecommendationIcs').addEventListener('click', () => latestRecommendation && downloadIcs([latestRecommendation], 'gowhen-recommendation.ics'));
  document.querySelector('#addGoogleCalendar').addEventListener('click', () => {
    if (!latestRecommendation) return;
    const event = calendarEvent(latestRecommendation);
    const url = new URL('https://calendar.google.com/calendar/render');
    url.searchParams.set('action', 'TEMPLATE'); url.searchParams.set('text', event.title); url.searchParams.set('dates', `${googleStamp(event.start)}/${googleStamp(event.end)}`); url.searchParams.set('details', event.description); url.searchParams.set('location', selectedPlace.name);
    window.open(url.toString(), '_blank', 'noopener');
  });
}

function setupCalendarAvailability() {
  const input = document.querySelector('#calendarImport');
  const status = document.querySelector('#calendarSyncStatus');
  input.addEventListener('click', event => {
    if (localStorage.getItem('gowhen-pro') !== 'active') { event.preventDefault(); document.querySelector('#plusDialog').showModal(); }
  });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    busyCalendarEvents = parseIcsEvents(await file.text());
    status.textContent = busyCalendarEvents.length ? t('calendarImported').replace('{count}', busyCalendarEvents.length) : t('calendarEmpty');
  });
  document.querySelector('#connectLiveCalendar').addEventListener('click', () => {
    document.querySelector('#plusDialog').showModal();
    status.textContent = t('liveSyncNeedsSetup');
  });
}

function setupAffiliateAds() {
  document.querySelector('#adConsent').hidden = Boolean(localStorage.getItem('gowhen-ad-preference'));
  document.querySelector('#declinePersonalAds').addEventListener('click', () => { localStorage.setItem('gowhen-ad-preference', 'contextual'); document.querySelector('#adConsent').hidden = true; });
  document.querySelector('#acceptPersonalAds').addEventListener('click', () => { localStorage.setItem('gowhen-ad-preference', 'personalized'); document.querySelector('#adConsent').hidden = true; });
}

function updateAffiliateAd(activity) {
  const ad = document.querySelector('#affiliateAd');
  if (localStorage.getItem('gowhen-plus') === 'active' || localStorage.getItem('gowhen-pro') === 'active') { ad.hidden = true; return; }
  if (localStorage.getItem('gowhen-ad-preference') === 'personalized') {
    const history = JSON.parse(localStorage.getItem('gowhen-ad-interests') || '{}'); history[activity] = (history[activity] || 0) + 1; localStorage.setItem('gowhen-ad-interests', JSON.stringify(history)); activity = Object.entries(history).sort((a,b) => b[1]-a[1])[0][0];
  }
  const offers = { dog: ['Dog-walking essentials','Dog food, treats and walking accessories for regular dog walkers.'], run: ['Runner recovery picks','Hydration, healthy snacks and recovery products for runners.'], cycle: ['Cycling essentials','Lights, bottles and practical gear for bicycle-track routes.'], walk: ['Comfortable walking gear','Shoes, light layers and hydration products for walks.'], beach: ['Beach-day essentials','Sun protection, water bottles and lightweight beach gear.'] };
  const offer = offers[activity] || ['Outdoor essentials','Products matched to your current outdoor activity.']; document.querySelector('#affiliateTitle').textContent = offer[0]; document.querySelector('#affiliateCopy').textContent = offer[1]; ad.hidden = false;
}

function parseIcsEvents(text) {
  const unfolded = text.replace(/\r?\n[ \t]/g, '');
  return unfolded.split('BEGIN:VEVENT').slice(1).map(block => {
    const startRaw = block.match(/DTSTART(?:;[^:]*)?:(\d{8}(?:T\d{6}Z?)?)/)?.[1];
    const endRaw = block.match(/DTEND(?:;[^:]*)?:(\d{8}(?:T\d{6}Z?)?)/)?.[1];
    return startRaw && endRaw ? { start: parseIcsDate(startRaw), end: parseIcsDate(endRaw) } : null;
  }).filter(event => event && !Number.isNaN(event.start.getTime()) && !Number.isNaN(event.end.getTime()));
}

function parseIcsDate(value) {
  const year = Number(value.slice(0, 4)), month = Number(value.slice(4, 6)) - 1, day = Number(value.slice(6, 8));
  if (!value.includes('T')) return new Date(year, month, day);
  const hour = Number(value.slice(9, 11)), minute = Number(value.slice(11, 13)), second = Number(value.slice(13, 15));
  return value.endsWith('Z') ? new Date(Date.UTC(year, month, day, hour, minute, second)) : new Date(year, month, day, hour, minute, second);
}

function setupShareActions() {
  document.querySelector('#shareWhatsApp').addEventListener('click', () => openShare(`https://wa.me/?text=${encodeURIComponent(inviteText())}`));
  document.querySelector('#shareFacebook').addEventListener('click', () => openShare(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl())}`));
  document.querySelector('#shareSms').addEventListener('click', () => { if (latestRecommendation) window.location.href = `sms:?&body=${encodeURIComponent(inviteText())}`; });
  document.querySelector('#shareNative').addEventListener('click', async () => {
    if (!latestRecommendation) return;
    if (navigator.share) await navigator.share({ title: 'GoWhen', text: inviteText() }).catch(() => {});
    else await copyInvite();
  });
  document.querySelector('#copyInvite').addEventListener('click', copyInvite);
}

function inviteText() {
  if (!latestRecommendation) return '';
  const event = calendarEvent(latestRecommendation);
  const locale = language === 'nl' ? 'nl-NL' : language === 'hu' ? 'hu-HU' : 'en-GB';
  const date = new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(event.start);
  const pronouns = { female: 'her', male: 'him', other: 'them' };
  const base = t('inviteText').replace('{name}', profile?.name || t('anonymousFriend')).replace('{activity}', translatedActivity(latestRecommendation.label)).replace('{place}', selectedPlace.name).replace('{date}', date).replace('{time}', `${timePart(latestRecommendation.startTime)}–${timePart(latestRecommendation.endTime)}`).replace('{pronoun}', pronouns[profile?.sex] || 'them').replace('{score}', latestRecommendation.score).replace('{url}', shareUrl());
  const calories = estimateCalories(activityProfiles[latestRecommendation.activity].met, normalizeWeight(), latestRecommendation.duration);
  const weather = `${Math.round(latestRecommendation.temp)}°C, ${Math.round(latestRecommendation.rain)}% ${t('rainShort')}, ${Math.round(latestRecommendation.wind)} km/h ${t('wind').toLowerCase()}`;
  const clothing = clothingAdvice(latestRecommendation, latestRecommendation.activity);
  const route = routeAdvice(latestRecommendation, latestRecommendation.activity, latestRecommendation.duration);
  if (language === 'nl') return `${base}\nWeer: ${weather}. Geschatte calorieën: ${calories} kcal.\nKledingadvies: ${clothing}\nRouteadvies: ${route}${affiliateShareLine(latestRecommendation.activity)}`;
  if (language === 'hu') return `${base}\nIdőjárás: ${weather}. Becsült kalória: ${calories} kcal.\nÖltözködési tanács: ${clothing}\nÚtvonalajánló: ${route}${affiliateShareLine(latestRecommendation.activity)}`;
  return `${base}\nWeather: ${weather}. Estimated calories: ${calories} kcal.\nClothing advice: ${clothing}\nRoute recommendation: ${route}${affiliateShareLine(latestRecommendation.activity)}`;
}

function affiliateShareLine(activity) {
  const links = {}; // Add only approved, trackable partner URLs here.
  return links[activity] ? `\nAffiliate offer: ${links[activity]}` : '';
}

function shareUrl() {
  const url = new URL(window.location.href);
  if (latestRecommendation) { url.searchParams.set('activity', latestRecommendation.activity); url.searchParams.set('start', latestRecommendation.startTime); url.searchParams.set('place', selectedPlace.name); }
  return url.toString();
}

function openShare(url) { if (latestRecommendation) window.open(url, '_blank', 'noopener,noreferrer'); }
async function copyInvite() {
  if (!latestRecommendation) return;
  await navigator.clipboard.writeText(inviteText());
  setStatus(t('inviteCopied'), false);
}

function calendarEvent(item) {
  const start = new Date(item.startTime);
  const end = new Date(item.endTime);
  return { start, end, title: `GoWhen · ${capitalize(translatedActivity(item.label))}`, description: `${item.score}% ${t('fit')} · ${clothingAdvice(item, item.activity)} Weather and calorie information is an estimate.` };
}

function downloadIcs(items, filename) {
  const body = items.map(item => {
    const event = calendarEvent(item);
    return ['BEGIN:VEVENT', `UID:${Date.now()}-${Math.random().toString(36).slice(2)}@gowhen`, `DTSTAMP:${icsStamp(new Date())}`, `DTSTART:${icsStamp(event.start)}`, `DTEND:${icsStamp(event.end)}`, `SUMMARY:${icsEscape(event.title)}`, `DESCRIPTION:${icsEscape(event.description)}`, `LOCATION:${icsEscape(selectedPlace.name)}`, 'END:VEVENT'].join('\r\n');
  }).join('\r\n');
  const blob = new Blob([`BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//GoWhen//Calendar Plan//EN\r\nCALSCALE:GREGORIAN\r\n${body}\r\nEND:VCALENDAR\r\n`], { type: 'text/calendar;charset=utf-8' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename; link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function googleStamp(date) { return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z'); }
function icsStamp(date) { return googleStamp(date); }
function icsEscape(value) { return String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;'); }

function setupProfile() {
  const dialog = document.querySelector('#profileDialog');
  const profileForm = document.querySelector('#profileForm');
  document.querySelector('#profileButton').addEventListener('click', () => {
    document.querySelector('#profileDialog h2').textContent = t('myProfile');
    if (profile) Object.entries(profile).forEach(([key, value]) => { if (profileForm.elements[key]) profileForm.elements[key].type === 'checkbox' ? profileForm.elements[key].checked = value : profileForm.elements[key].value = value; });
    dialog.showModal();
  });
  document.querySelector('#registerButton').addEventListener('click', () => { document.querySelector('#profileDialog h2').textContent = t('register'); dialog.showModal(); });
  document.querySelector('#closeProfile').addEventListener('click', () => dialog.close());
  profileForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(profileForm);
    profile = Object.fromEntries(data.entries());
    profile.consent = profileForm.elements.consent.checked;
    localStorage.setItem('gowhen-profile', JSON.stringify(profile));
    updateProfileButton();
    dialog.close();
  });
  document.querySelector('#deleteProfile').addEventListener('click', () => {
    localStorage.removeItem('gowhen-profile'); profile = null; profileForm.reset(); updateProfileButton(); dialog.close();
  });
  updateProfileButton();
}

function updateProfileButton() {
  const button = document.querySelector('#profileButton');
  if (button) { button.hidden = !profile; button.textContent = profile?.name || t('myProfile'); }
  const registerButton = document.querySelector('#registerButton');
  if (registerButton) { registerButton.hidden = Boolean(profile); registerButton.textContent = t('register'); }
}

function t(key) { return translations[language][key] || translations.en[key] || key; }

function distanceKm(a, b) {
  const rad = value => value * Math.PI / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const q = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q));
}

function weatherSymbol(code) {
  if (code === 0) return '☀';
  if ([1,2].includes(code)) return '◒';
  if (code === 3) return '☁';
  if ([45,48].includes(code)) return '≋';
  if (code >= 51 && code <= 67) return '☂';
  if (code >= 71 && code <= 77) return '✣';
  if (code >= 80 && code <= 82) return '☔';
  if (code >= 95) return 'ϟ';
  return '◒';
}

function setStatus(message, error = true) { statusEl.textContent = message; statusEl.style.color = error ? '#9a4d3c' : '#587267'; }
function average(values) { return values.reduce((a, b) => a + b, 0) / values.length; }
function pad(value) { return String(value).padStart(2, '0'); }
function addMinutes(time, minutes) {
  const date = new Date(time);
  date.setMinutes(date.getMinutes() + minutes);
  return `${localDateKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function timePart(time) { return time.slice(11, 16); }
function estimateCalories(met, weight, durationMinutes) { return Math.round(met * 3.5 * weight / 200 * durationMinutes); }
function normalizeDuration() {
  const input = document.querySelector('#durationInput');
  const value = Math.max(15, Math.min(360, Math.round(Number(input.value || 60) / 15) * 15));
  input.value = value;
  return value;
}
function normalizeWeight() {
  return Math.max(35, Math.min(250, Math.round(Number(profile?.weight || 70))));
}
function capitalize(value) { return value.charAt(0).toUpperCase() + value.slice(1); }
function localDateKey(date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
