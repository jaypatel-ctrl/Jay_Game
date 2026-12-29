// All lesson content. The sound of each English word is written once in Hindi letters;
// app.js turns it into Gujarati letters for people who learn through Gujarati.
//
// words: english | sound | gujarati | hindi | picture
// lines: english, *gap word* marked | sound | gujarati | hindi | two wrong words for the gap
// qa:    question | right reply | wrong reply | wrong reply | question in gujarati | question in hindi
const UNITS = [
{ en: 'Hello', gu: 'નમસ્તે', hi: 'नमस्ते',
  tipGu: '“I am” એટલે “હું છું”. I સાથે am, You સાથે are, અને He / She / It સાથે is આવે.',
  tipHi: '“I am” यानी “मैं हूँ”। I के साथ am, You के साथ are, और He / She / It के साथ is आता है।',
  words: `Hello|हेलो|નમસ્તે|नमस्ते|👋
Name|नेम|નામ|नाम|🏷️
Friend|फ्रेन्ड|મિત્ર|दोस्त|🤝
Thank you|थैंक यू|આભાર|धन्यवाद|🙏
Please|प्लीज़|મહેરબાની કરીને|कृपया|🙂
Sorry|सॉरी|માફ કરશો|माफ़ कीजिए|😔
Yes|यस|હા|हाँ|✅
No|नो|ના|नहीं|❌`,
  lines: `My *name* is Ravi.|माय नेम इज़ रवि|મારું નામ રવિ છે.|मेरा नाम रवि है।|friend,hello
I *am* from Gujarat.|आय ऍम फ्रॉम गुजरात|હું ગુજરાતથી છું.|मैं गुजरात से हूँ।|is,are
How *are* you?|हाउ आर यू|તમે કેમ છો?|आप कैसे हैं?|is,am
I am *fine*.|आय ऍम फाइन|હું મજામાં છું.|मैं ठीक हूँ।|name,please
She *is* my friend.|शी इज़ माय फ्रेन्ड|તે મારી મિત્ર છે.|वह मेरी दोस्त है।|am,are
Nice to *meet* you.|नाइस टु मीट यू|તમને મળીને આનંદ થયો.|आपसे मिलकर ख़ुशी हुई।|name,thank`,
  qa: `What is your name?|My name is Ravi.|I am fine.|Yes, please.|તમારું નામ શું છે?|आपका नाम क्या है?
How are you?|I am fine, thank you.|I am from Surat.|My name is Meena.|તમે કેમ છો?|आप कैसे हैं?
Where are you from?|I am from Gujarat.|I am happy.|No, sorry.|તમે ક્યાંથી છો?|आप कहाँ से हैं?` },

{ en: 'Family', gu: 'પરિવાર', hi: 'परिवार',
  tipGu: 'He છોકરા કે પુરુષ માટે અને She છોકરી કે સ્ત્રી માટે. એ જ રીતે his એટલે “તેનો (પુરુષ)” અને her એટલે “તેનો (સ્ત્રી)”.',
  tipHi: 'He लड़के या पुरुष के लिए और She लड़की या स्त्री के लिए। इसी तरह his यानी “उसका (पुरुष)” और her यानी “उसका (स्त्री)”।',
  words: `Mother|मधर|માતા|माँ|👩
Father|फाधर|પિતા|पिता|👨
Brother|ब्रधर|ભાઈ|भाई|👦
Sister|सिस्टर|બહેન|बहन|👧
Son|सन|દીકરો|बेटा|🧒
Daughter|डॉटर|દીકરી|बेटी|👧🏽
Wife|वाइफ|પત્ની|पत्नी|👰
Husband|हज़्बन्ड|પતિ|पति|🤵`,
  lines: `This is my *mother*.|धिस इज़ माय मधर|આ મારી માતા છે.|यह मेरी माँ है।|father,brother
I *have* two brothers.|आय हैव टू ब्रधर्स|મારે બે ભાઈ છે.|मेरे दो भाई हैं।|has,am
She *has* one son.|शी हैज़ वन सन|તેને એક દીકરો છે.|उसका एक बेटा है।|have,are
*He* is my father.|ही इज़ माय फाधर|તે મારા પિતા છે.|वे मेरे पिता हैं।|She,It
We *are* a happy family.|वी आर अ हैपी फैमिली|અમે સુખી પરિવાર છીએ.|हम एक सुखी परिवार हैं।|is,am
My sister *lives* in Surat.|माय सिस्टर लिव्ज़ इन सूरत|મારી બહેન સુરતમાં રહે છે.|मेरी बहन सूरत में रहती है।|live,living`,
  qa: `Who is she?|She is my sister.|He is my brother.|I am her.|તે (સ્ત્રી) કોણ છે?|वह (स्त्री) कौन है?
Do you have a brother?|Yes, I have one brother.|Yes, he is fine.|No, I am not.|શું તમારે ભાઈ છે?|क्या आपका कोई भाई है?
Where does your sister live?|She lives in Surat.|She is a teacher.|I live with her name.|તમારી બહેન ક્યાં રહે છે?|आपकी बहन कहाँ रहती है?` },

{ en: 'Food', gu: 'ખાવાનું', hi: 'खाना',
  tipGu: 'વિનંતી માટે “I want” કરતાં “I would like” વધારે નમ્ર છે: I would like tea, please.',
  tipHi: 'माँगने के लिए “I want” से “I would like” ज़्यादा विनम्र है: I would like tea, please.',
  words: `Water|वॉटर|પાણી|पानी|💧
Tea|टी|ચા|चाय|☕
Milk|मिल्क|દૂધ|दूध|🥛
Rice|राइस|ભાત|चावल|🍚
Bread|ब्रेड|બ્રેડ|ब्रेड|🍞
Fruit|फ्रूट|ફળ|फल|🍎
Vegetable|वेजटेबल|શાકભાજી|सब्ज़ी|🥦
Salt|सॉल्ट|મીઠું|नमक|🧂`,
  lines: `I *drink* tea every day.|आय ड्रिंक टी ऍव्री डे|હું રોજ ચા પીઉં છું.|मैं रोज़ चाय पीता हूँ।|eat,drinks
She *eats* rice.|शी ईट्स राइस|તે ભાત ખાય છે.|वह चावल खाती है।|eat,drinks
I would *like* some water.|आय वुड लाइक सम वॉटर|મને થોડું પાણી જોઈએ છે.|मुझे थोड़ा पानी चाहिए।|eat,am
Are you *hungry*?|आर यू हंग्री|શું તમને ભૂખ લાગી છે?|क्या आपको भूख लगी है?|water,food
The food is very *good*.|ध फूड इज़ व्हेरी गुड|ખાવાનું બહુ સરસ છે.|खाना बहुत अच्छा है।|bad,hungry
Please *give* me salt.|प्लीज़ गिव मी सॉल्ट|મહેરબાની કરીને મને મીઠું આપો.|कृपया मुझे नमक दीजिए।|take,eat`,
  qa: `Would you like some tea?|Yes, please.|I am a tea.|It is Monday.|શું તમે થોડી ચા લેશો?|क्या आप थोड़ी चाय लेंगे?
What do you want to eat?|I want rice and vegetables.|I want to sleep.|I drink water.|તમારે શું ખાવું છે?|आप क्या खाना चाहते हैं?
Is the food good?|Yes, it is very good.|Yes, I am hungry.|No, he is not.|શું ખાવાનું સારું છે?|क्या खाना अच्छा है?` },

{ en: 'Numbers and time', gu: 'આંકડા અને સમય', hi: 'गिनती और समय',
  tipGu: 'કલાક માટે at વપરાય (at 7 o’clock) અને દિવસ માટે on (on Monday).',
  tipHi: 'घंटे के लिए at आता है (at 7 o’clock) और दिन के लिए on (on Monday)।',
  words: `Today|टुडे|આજે|आज|📅
Tomorrow|टुमॉरो|આવતી કાલે|आने वाला कल|⏭️
Yesterday|यस्टरडे|ગઈ કાલે|बीता हुआ कल|⏮️
Morning|मॉर्निंग|સવાર|सुबह|🌅
Night|नाइट|રાત|रात|🌙
Week|वीक|અઠવાડિયું|हफ़्ता|🗓️
Hour|आवर|કલાક|घंटा|⏰
Hundred|हन्ड्रेड|સો|सौ|💯`,
  lines: `What *time* is it?|व्हॉट टाइम इज़ इट|કેટલા વાગ્યા છે?|कितने बजे हैं?|day,hour
It is *seven* o'clock.|इट इज़ सेवन ओक्लॉक|સાત વાગ્યા છે.|सात बजे हैं।|eight,six
Today *is* Monday.|टुडे इज़ मन्डे|આજે સોમવાર છે.|आज सोमवार है।|are,am
I wake up *at* six.|आय वेक अप ऍट सिक्स|હું છ વાગ્યે જાગું છું.|मैं छह बजे जागता हूँ।|on,in
I have a meeting *on* Friday.|आय हैव अ मीटिंग ऑन फ्राइडे|મારે શુક્રવારે મીટિંગ છે.|शुक्रवार को मेरी मीटिंग है।|at,in
See you *tomorrow*.|सी यू टुमॉरो|કાલે મળીશું.|कल मिलते हैं।|yesterday,morning`,
  qa: `What time is it?|It is five o'clock.|It is Monday.|It is hot.|કેટલા વાગ્યા છે?|कितने बजे हैं?
What day is it today?|Today is Friday.|It is ten o'clock.|I am ten.|આજે કયો વાર છે?|आज कौन सा दिन है?
When do you wake up?|I wake up at six.|I wake up in bed.|I sleep at night.|તમે ક્યારે જાગો છો?|आप कब जागते हैं?` },

{ en: 'Daily life', gu: 'રોજની વાત', hi: 'रोज़ की बात',
  tipGu: 'He / She / It સાથે કામના શબ્દને s લાગે: I go, પણ He goes. I work, પણ She works.',
  tipHi: 'He / She / It के साथ क्रिया में s लगता है: I go, लेकिन He goes. I work, लेकिन She works.',
  words: `Wake up|वेक अप|જાગવું|जागना|⏰
Eat|ईट|ખાવું|खाना|🍽️
Go|गो|જવું|जाना|🚶
Work|वर्क|કામ કરવું|काम करना|🛠️
Read|रीड|વાંચવું|पढ़ना|📖
Write|राइट|લખવું|लिखना|✍️
Cook|कुक|રાંધવું|पकाना|🍳
Sleep|स्लीप|ઊંઘવું|सोना|😴`,
  lines: `I *go* to work by bus.|आय गो टु वर्क बाय बस|હું બસથી કામે જાઉં છું.|मैं बस से काम पर जाता हूँ।|goes,going
He *goes* to school.|ही गोज़ टु स्कूल|તે શાળાએ જાય છે.|वह स्कूल जाता है।|go,going
I *do* not eat meat.|आय डू नॉट ईट मीट|હું માંસ નથી ખાતો.|मैं मांस नहीं खाता।|does,am
She *does* not like tea.|शी डज़ नॉट लाइक टी|તેને ચા નથી ગમતી.|उसे चाय पसंद नहीं है।|do,is
We *watch* TV at night.|वी वॉच टीवी ऍट नाइट|અમે રાત્રે ટીવી જોઈએ છીએ.|हम रात को टीवी देखते हैं।|watches,read
I am *reading* a book.|आय ऍम रीडिंग अ बुक|હું ચોપડી વાંચી રહ્યો છું.|मैं किताब पढ़ रहा हूँ।|read,reads`,
  qa: `What are you doing?|I am reading a book.|I am a book.|I read yesterday.|તમે શું કરી રહ્યા છો?|आप क्या कर रहे हैं?
How do you go to work?|I go by bus.|I go at nine.|I go every day.|તમે કામે કેવી રીતે જાઓ છો?|आप काम पर कैसे जाते हैं?
Do you like tea?|Yes, I do.|Yes, I am.|Yes, it does.|શું તમને ચા ગમે છે?|क्या आपको चाय पसंद है?` },

{ en: 'Shopping', gu: 'ખરીદી', hi: 'ख़रीदारी',
  tipGu: 'કિંમત પૂછવા How much, અને સંખ્યા પૂછવા How many: How much is it? How many apples?',
  tipHi: 'दाम पूछने के लिए How much, और गिनती पूछने के लिए How many: How much is it? How many apples?',
  words: `Shop|शॉप|દુકાન|दुकान|🏪
Money|मनी|પૈસા|पैसे|💵
Price|प्राइस|કિંમત|दाम|🏷️
Buy|बाय|ખરીદવું|ख़रीदना|🛒
Cheap|चीप|સસ્તું|सस्ता|👍
Expensive|ऍक्सपेन्सिव|મોંઘું|महँगा|💎
Bag|बैग|થેલી|थैला|🛍️
Shirt|शर्ट|શર્ટ|कमीज़|👕`,
  lines: `How *much* is this?|हाउ मच इज़ धिस|આ કેટલાનું છે?|यह कितने का है?|many,price
It is too *expensive*.|इट इज़ टू ऍक्सपेन्सिव|આ બહુ મોંઘું છે.|यह बहुत महँगा है।|cheap,money
I want to *buy* a shirt.|आय वॉन्ट टु बाय अ शर्ट|મારે શર્ટ ખરીદવું છે.|मुझे कमीज़ ख़रीदनी है।|buys,sell
Do you have a *bigger* size?|डू यू हैव अ बिगर साइज़|શું તમારી પાસે મોટી સાઇઝ છે?|क्या आपके पास बड़ा साइज़ है?|big,small
Can I *pay* by card?|कैन आय पे बाय कार्ड|શું હું કાર્ડથી પૈસા આપી શકું?|क्या मैं कार्ड से पैसे दे सकता हूँ?|buy,price
Please *give* me a bag.|प्लीज़ गिव मी अ बैग|મહેરબાની કરીને મને થેલી આપો.|कृपया मुझे एक थैला दीजिए।|take,buy`,
  qa: `How much is this shirt?|It is five hundred rupees.|It is a blue shirt.|There are two shirts.|આ શર્ટ કેટલાનું છે?|यह कमीज़ कितने की है?
Can I help you?|Yes, I want a shirt.|Yes, you are.|No, he cannot.|શું હું તમને મદદ કરી શકું?|क्या मैं आपकी मदद कर सकता हूँ?
Cash or card?|Card, please.|Blue, please.|Two hundred.|રોકડા કે કાર્ડ?|नक़द या कार्ड?` },

{ en: 'Travel', gu: 'મુસાફરી', hi: 'सफ़र',
  tipGu: 'રસ્તો પૂછતાં પહેલાં “Excuse me” કહો. એ “સાંભળો ને” કહેવાની નમ્ર રીત છે.',
  tipHi: 'रास्ता पूछने से पहले “Excuse me” कहें। यह “सुनिए” कहने का विनम्र तरीक़ा है।',
  words: `Train|ट्रेन|ટ્રેન|रेलगाड़ी|🚆
Ticket|टिकिट|ટિકિટ|टिकट|🎫
Road|रोड|રસ્તો|सड़क|🛣️
Left|लेफ्ट|ડાબે|बाएँ|⬅️
Right|राइट|જમણે|दाएँ|➡️
Near|नियर|નજીક|पास|📍
Far|फार|દૂર|दूर|🔭
Airport|ऍरपोर्ट|એરપોર્ટ|हवाई अड्डा|✈️`,
  lines: `*Where* is the station?|व्हेर इज़ ध स्टेशन|સ્ટેશન ક્યાં છે?|स्टेशन कहाँ है?|What,When
Turn *left* here.|टर्न लेफ्ट हियर|અહીંથી ડાબે વળો.|यहाँ से बाएँ मुड़िए।|right,near
Go *straight*, please.|गो स्ट्रेट प्लीज़|સીધા જાઓ.|सीधे जाइए।|left,far
The train is *late*.|ध ट्रेन इज़ लेट|ટ્રેન મોડી છે.|रेलगाड़ी देर से है।|far,early
I need *a* ticket to Mumbai.|आय नीड अ टिकिट टु मुंबई|મારે મુંબઈની એક ટિકિટ જોઈએ છે.|मुझे मुंबई का एक टिकट चाहिए।|an,two
How *far* is the airport?|हाउ फार इज़ ध ऍरपोर्ट|એરપોર્ટ કેટલું દૂર છે?|हवाई अड्डा कितनी दूर है?|near,many`,
  qa: `Excuse me, where is the station?|Go straight and turn left.|The train is blue.|It is ten o'clock.|માફ કરશો, સ્ટેશન ક્યાં છે?|सुनिए, स्टेशन कहाँ है?
When does the train leave?|It leaves at nine.|It leaves from Surat.|It is a fast train.|ટ્રેન ક્યારે ઊપડે છે?|रेलगाड़ी कब छूटती है?
Is it far?|No, it is very near.|No, he is late.|Yes, I am.|શું એ દૂર છે?|क्या वह दूर है?` },

{ en: 'Health', gu: 'તબિયત', hi: 'सेहत',
  tipGu: 'દુખાવો કહેવા “I have” વાપરો: I have a headache (મને માથું દુખે છે), I have a fever (મને તાવ છે).',
  tipHi: 'दर्द बताने के लिए “I have” लगाएँ: I have a headache (मुझे सिरदर्द है), I have a fever (मुझे बुख़ार है)।',
  words: `Doctor|डॉक्टर|ડૉક્ટર|डॉक्टर|🩺
Medicine|मेडिसिन|દવા|दवा|💊
Fever|फीवर|તાવ|बुख़ार|🤒
Pain|पेन|દુખાવો|दर्द|😣
Head|हेड|માથું|सिर|🙆
Stomach|स्टमक|પેટ|पेट|🫄
Hand|हैन्ड|હાથ|हाथ|✋
Tired|टायर्ड|થાકેલું|थका हुआ|🥱`,
  lines: `I *have* a fever.|आय हैव अ फीवर|મને તાવ છે.|मुझे बुख़ार है।|am,has
I am *not* feeling well.|आय ऍम नॉट फीलिंग वेल|મારી તબિયત સારી નથી.|मेरी तबीयत ठीक नहीं है।|no,don't
Take this *medicine* twice a day.|टेक धिस मेडिसिन ट्वाइस अ डे|આ દવા દિવસમાં બે વાર લો.|यह दवा दिन में दो बार लीजिए।|doctor,fever
My head *hurts*.|माय हेड हर्ट्स|મારું માથું દુખે છે.|मेरा सिर दुखता है।|hurt,pain
You *should* rest.|यू शुड रेस्ट|તમારે આરામ કરવો જોઈએ.|आपको आराम करना चाहिए।|are,has
Please *call* a doctor.|प्लीज़ कॉल अ डॉक्टर|મહેરબાની કરીને ડૉક્ટરને બોલાવો.|कृपया डॉक्टर को बुलाइए।|take,go`,
  qa: `What is the problem?|I have a headache.|I have a car.|I am a doctor.|શું તકલીફ છે?|क्या तकलीफ़ है?
Since when do you have a fever?|Since yesterday.|At the hospital.|Two tablets.|તમને ક્યારથી તાવ છે?|आपको कब से बुख़ार है?
How do you feel now?|I feel better, thank you.|I am at home.|It is a medicine.|હવે તમને કેવું લાગે છે?|अब आप कैसा महसूस कर रहे हैं?` },

{ en: 'Work', gu: 'નોકરી અને કામ', hi: 'नौकरी और काम',
  tipGu: 'કામ વિશે a / an ન ભૂલો: I am a teacher. I am an engineer. (a, e, i, o, u ના અવાજ પહેલાં an.)',
  tipHi: 'काम बताते समय a / an न भूलें: I am a teacher. I am an engineer. (a, e, i, o, u की आवाज़ से पहले an.)',
  words: `Job|जॉब|નોકરી|नौकरी|💼
Office|ऑफिस|ઑફિસ|दफ़्तर|🏢
Teacher|टीचर|શિક્ષક|शिक्षक|👩‍🏫
Engineer|ऍन्जिनियर|એન્જિનિયર|इंजीनियर|👷
Meeting|मीटिंग|મીટિંગ|बैठक|👥
Salary|सैलरी|પગાર|तनख़्वाह|💰
Help|हेल्प|મદદ|मदद|🆘
Busy|बिज़ी|વ્યસ્ત|व्यस्त|📞`,
  lines: `I *work* in an office.|आय वर्क इन ऍन ऑफिस|હું ઑફિસમાં કામ કરું છું.|मैं दफ़्तर में काम करता हूँ।|works,am
She is *an* engineer.|शी इज़ ऍन ऍन्जिनियर|તે એન્જિનિયર છે.|वह इंजीनियर है।|a,the
Can you *help* me?|कैन यू हेल्प मी|શું તમે મને મદદ કરી શકો?|क्या आप मेरी मदद कर सकते हैं?|helps,busy
I *am* busy now.|आय ऍम बिज़ी नाउ|હું અત્યારે વ્યસ્ત છું.|मैं अभी व्यस्त हूँ।|is,have
I will *send* it today.|आय विल सेन्ड इट टुडे|હું એ આજે મોકલીશ.|मैं इसे आज भेजूँगा।|sent,sends
Please *explain* it again.|प्लीज़ ऍक्सप्लेन इट अगेन|મહેરબાની કરીને ફરીથી સમજાવો.|कृपया फिर से समझाइए।|meeting,explains`,
  qa: `What do you do?|I am a teacher.|I am fine.|I do not like it.|તમે શું કામ કરો છો?|आप क्या काम करते हैं?
Where do you work?|I work in an office.|I work at nine.|I work hard.|તમે ક્યાં કામ કરો છો?|आप कहाँ काम करते हैं?
Are you free now?|Sorry, I am busy.|Sorry, I am free shipping.|Yes, it is.|શું તમે અત્યારે ફ્રી છો?|क्या आप अभी ख़ाली हैं?` },

{ en: 'Yesterday', gu: 'ગઈ કાલની વાત', hi: 'बीते कल की बात',
  tipGu: 'વીતેલી વાત માટે શબ્દ બદલાય: go → went, eat → ate, see → saw, work → worked. પણ did પછી મૂળ શબ્દ: I did not go.',
  tipHi: 'बीती बात के लिए शब्द बदलता है: go → went, eat → ate, see → saw, work → worked. लेकिन did के बाद मूल शब्द: I did not go.',
  words: `Went|वेन्ट|ગયા|गए|🚶
Ate|एट|ખાધું|खाया|🍽️
Saw|सॉ|જોયું|देखा|👀
Came|केम|આવ્યા|आए|🏠
Bought|बॉट|ખરીદ્યું|ख़रीदा|🛒
Said|सेड|કહ્યું|कहा|💬
Made|मेड|બનાવ્યું|बनाया|🔨
Forgot|फर्गॉट|ભૂલી ગયા|भूल गए|🤔`,
  lines: `I *went* to the market.|आय वेन्ट टु ध मार्केट|હું બજાર ગયો હતો.|मैं बाज़ार गया था।|go,going
We *saw* a movie.|वी सॉ अ मूवी|અમે ફિલ્મ જોઈ.|हमने फ़िल्म देखी।|see,seen
I did not *go* there.|आय डिड नॉट गो धेअर|હું ત્યાં નહોતો ગયો.|मैं वहाँ नहीं गया।|went,goes
She *was* at home.|शी वॉज़ ऍट होम|તે ઘરે હતી.|वह घर पर थी।|were,is
They *were* very happy.|धे वर व्हेरी हैपी|તેઓ બહુ ખુશ હતા.|वे बहुत ख़ुश थे।|was,are
What *did* you eat?|व्हॉट डिड यू ईट|તમે શું ખાધું?|आपने क्या खाया?|do,are`,
  qa: `What did you do yesterday?|I went to the market.|I go to the market.|I will go tomorrow.|તમે ગઈ કાલે શું કર્યું?|आपने कल क्या किया?
Did you see the movie?|Yes, I did.|Yes, I am.|Yes, I do.|શું તમે ફિલ્મ જોઈ?|क्या आपने फ़िल्म देखी?
Where were you?|I was at home.|I am going home.|I were home.|તમે ક્યાં હતા?|आप कहाँ थे?` },

{ en: 'Tomorrow', gu: 'આવતી કાલની વાત', hi: 'आने वाले कल की बात',
  tipGu: 'આવતા સમય માટે will અથવા going to: I will call you. I am going to buy a car. will પછી મૂળ શબ્દ જ આવે.',
  tipHi: 'आने वाले समय के लिए will या going to: I will call you. I am going to buy a car. will के बाद मूल शब्द ही आता है।',
  words: `Plan|प्लान|યોજના|योजना|📝
Learn|लर्न|શીખવું|सीखना|🎓
Start|स्टार्ट|શરૂ કરવું|शुरू करना|▶️
Finish|फिनिश|પૂરું કરવું|पूरा करना|🏁
Visit|विज़िट|મુલાકાત લેવી|मिलने जाना|🚪
Wait|वेट|રાહ જોવી|इंतज़ार करना|⌛
Dream|ड्रीम|સપનું|सपना|💭
Soon|सून|જલ્દી|जल्दी|🔜`,
  lines: `I *will* call you tomorrow.|आय विल कॉल यू टुमॉरो|હું તમને કાલે ફોન કરીશ.|मैं आपको कल फ़ोन करूँगा।|am,did
I am *going* to learn English.|आय ऍम गोइंग टु लर्न इंग्लिश|હું અંગ્રેજી શીખવાનો છું.|मैं अंग्रेज़ी सीखने वाला हूँ।|go,went
She will *come* soon.|शी विल कम सून|તે જલ્દી આવશે.|वह जल्दी आएगी।|came,comes
It *will* rain today.|इट विल रेन टुडे|આજે વરસાદ પડશે.|आज बारिश होगी।|is,did
We will not *be* late.|वी विल नॉट बी लेट|અમે મોડા નહીં પડીએ.|हम देर नहीं करेंगे।|are,is
*What* will you do?|व्हॉट विल यू डू|તમે શું કરશો?|आप क्या करेंगे?|Where,Who`,
  qa: `What will you do tomorrow?|I will visit my friend.|I visited my friend.|I am my friend.|તમે કાલે શું કરશો?|आप कल क्या करेंगे?
Will you come with me?|Yes, I will.|Yes, I did.|Yes, I was.|શું તમે મારી સાથે આવશો?|क्या आप मेरे साथ आएँगे?
When will you finish?|I will finish soon.|I finished yesterday.|I will finish it with Ravi.|તમે ક્યારે પૂરું કરશો?|आप कब पूरा करेंगे?` },

{ en: 'Talking freely', gu: 'છૂટથી વાત', hi: 'खुलकर बात',
  tipGu: 'ન સમજાય તો અટકશો નહીં. કહો: Sorry, could you say that again? અથવા Please speak slowly.',
  tipHi: 'समझ न आए तो रुकिए मत। कहिए: Sorry, could you say that again? या Please speak slowly.',
  words: `Think|थिंक|વિચારવું|सोचना|🤔
Understand|अन्डरस्टैन्ड|સમજવું|समझना|💡
Speak|स्पीक|બોલવું|बोलना|🗣️
Listen|लिसन|સાંભળવું|सुनना|👂
Slowly|स्लोली|ધીમેથી|धीरे से|🐢
Because|बिकॉज़|કારણ કે|क्योंकि|🔗
Always|ऑल्वेज़|હંમેશાં|हमेशा|♾️
Never|नेवर|ક્યારેય નહીં|कभी नहीं|🚫`,
  lines: `I *do* not understand.|आय डू नॉट अन्डरस्टैन्ड|મને સમજાતું નથી.|मुझे समझ नहीं आया।|am,does
Please speak *slowly*.|प्लीज़ स्पीक स्लोली|મહેરબાની કરીને ધીમેથી બોલો.|कृपया धीरे बोलिए।|slow,always
I *think* you are right.|आय थिंक यू आर राइट|મને લાગે છે કે તમે સાચા છો.|मुझे लगता है कि आप सही हैं।|thinks,listen
I like it *because* it is easy.|आय लाइक इट बिकॉज़ इट इज़ ईज़ी|મને એ ગમે છે કારણ કે એ સહેલું છે.|मुझे यह पसंद है क्योंकि यह आसान है।|but,never
Could you *say* that again?|कुड यू से धैट अगेन|શું તમે એ ફરીથી કહેશો?|क्या आप वह फिर से कहेंगे?|said,speak
I *can* speak English now.|आय कैन स्पीक इंग्लिश नाउ|હવે હું અંગ્રેજી બોલી શકું છું.|अब मैं अंग्रेज़ी बोल सकता हूँ।|am,does`,
  qa: `Do you understand?|Sorry, please say it again.|Sorry, I am twenty.|Yes, I am.|શું તમને સમજાયું?|क्या आप समझे?
Why do you learn English?|Because I want a good job.|Because of Monday.|At seven o'clock.|તમે અંગ્રેજી કેમ શીખો છો?|आप अंग्रेज़ी क्यों सीखते हैं?
What do you think?|I think it is a good idea.|I think at home.|I am thinking yesterday.|તમને શું લાગે છે?|आपको क्या लगता है?` }
];

// Prepared talks with the robot. ok: what a sensible reply holds; try: two model replies.
const TALKS = [
{ id: 'intro', icon: '👋', en: 'Meet Bolu', gu: 'ઓળખાણ', hi: 'जान-पहचान', steps: [
  { say: 'Hello! I am Bolu. What is your name?', gu: 'નમસ્તે! હું બોલુ છું. તમારું નામ શું છે?', hi: 'नमस्ते! मैं बोलू हूँ। आपका नाम क्या है?', ok: '', try: ['My name is Ravi.', 'I am Meena.'] },
  { say: 'Nice to meet you! Where do you live?', gu: 'તમને મળીને આનંદ થયો! તમે ક્યાં રહો છો?', hi: 'आपसे मिलकर ख़ुशी हुई! आप कहाँ रहते हैं?', ok: '\\b(in|at|from|live|near)\\b', try: ['I live in Ahmedabad.', 'I am from Surat.'] },
  { say: 'That is a nice place. What do you do?', gu: 'સરસ જગ્યા છે. તમે શું કામ કરો છો?', hi: 'अच्छी जगह है। आप क्या काम करते हैं?', ok: "\\b(work|am|i'm|study|student|job|run|have|business|housewife|retired)\\b", try: ['I work in an office.', 'I am a student.'] },
  { say: 'Great! What do you like to do in your free time?', gu: 'સરસ! ફુરસદમાં તમને શું કરવું ગમે છે?', hi: 'बढ़िया! ख़ाली समय में आपको क्या करना पसंद है?', ok: '\\b(like|love|play|watch|read|cook|listen|enjoy|go|sleep|music|cricket|walk)\\b', try: ['I like to play cricket.', 'I like to read books.'] },
  { say: 'Why do you want to learn English?', gu: 'તમારે અંગ્રેજી કેમ શીખવું છે?', hi: 'आप अंग्रेज़ी क्यों सीखना चाहते हैं?', ok: '\\b(because|for|to|want|need|job|travel|talk|speak)\\b', try: ['Because I want a good job.', 'I want to travel.'] } ] },
{ id: 'food', icon: '🍛', en: 'At a restaurant', gu: 'હોટલમાં જમવા', hi: 'होटल में खाना', steps: [
  { say: 'Good evening! A table for how many people?', gu: 'શુભ સાંજ! કેટલા લોકો માટે ટેબલ?', hi: 'नमस्कार! कितने लोगों के लिए टेबल?', ok: '\\b(one|two|three|four|five|six|seven|eight|\\d+|table|me|us)\\b', try: ['A table for two, please.', 'We are four people.'] },
  { say: 'Please sit here. What would you like to drink?', gu: 'અહીં બેસો. તમે શું પીશો?', hi: 'यहाँ बैठिए। आप क्या पीना चाहेंगे?', ok: '\\b(water|tea|coffee|juice|milk|lassi|soda|drink|nothing|like|buttermilk|coke)\\b', try: ['I would like some water, please.', 'Two cups of tea, please.'] },
  { say: 'Sure. And what would you like to eat?', gu: 'ચોક્કસ. અને તમે શું જમશો?', hi: 'ज़रूर। और आप क्या खाना चाहेंगे?', ok: '\\b(like|want|have|rice|dal|roti|pizza|dosa|thali|paneer|bread|vegetables?|please|order|soup|salad)\\b', try: ['I would like rice and dal.', 'Can I have one thali, please?'] },
  { say: 'Do you want it spicy?', gu: 'શું તમારે એ તીખું જોઈએ છે?', hi: 'क्या आपको यह तीखा चाहिए?', ok: '\\b(yes|no|not|little|less|very|spicy|medium)\\b', try: ['No, less spicy, please.', 'Yes, very spicy.'] },
  { say: 'Here is your food. Is everything okay?', gu: 'આ રહ્યું તમારું ખાવાનું. બધું બરાબર છે?', hi: 'यह रहा आपका खाना। सब ठीक है?', ok: '\\b(yes|no|good|great|okay|ok|thank|thanks|nice|cold|bill|delicious|tasty)\\b', try: ['Yes, it is very good. Thank you.', 'Can I have the bill, please?'] } ] },
{ id: 'shop', icon: '🛍️', en: 'Buying clothes', gu: 'કપડાંની ખરીદી', hi: 'कपड़ों की ख़रीदारी', steps: [
  { say: 'Hello! Can I help you?', gu: 'નમસ્તે! શું હું તમને મદદ કરી શકું?', hi: 'नमस्ते! क्या मैं आपकी मदद कर सकता हूँ?', ok: '\\b(yes|want|need|looking|shirt|dress|saree|jeans|please|buy|show|shoes)\\b', try: ['Yes, I want a shirt.', 'I am looking for a dress.'] },
  { say: 'What colour do you like?', gu: 'તમને કયો રંગ ગમે છે?', hi: 'आपको कौन सा रंग पसंद है?', ok: '\\b(red|blue|green|black|white|yellow|pink|orange|brown|grey|gray|purple|any|colou?r|like)\\b', try: ['I like blue.', 'Do you have it in black?'] },
  { say: 'Which size do you need?', gu: 'તમારે કઈ સાઇઝ જોઈએ?', hi: 'आपको कौन सा साइज़ चाहिए?', ok: '\\b(small|medium|large|xl|size|big|bigger|\\d+|[sml])\\b', try: ['Medium, please.', 'I need a large size.'] },
  { say: 'This one is eight hundred rupees.', gu: 'આ આઠસો રૂપિયાનું છે.', hi: 'यह आठ सौ रुपये का है।', ok: '\\b(expensive|cheap|cheaper|okay|ok|take|less|discount|good|much|price|fine|buy|yes|no)\\b', try: ['It is too expensive. Can you give a discount?', 'Okay, I will take it.'] },
  { say: 'All right, I will give you ten percent off. Cash or card?', gu: 'સારું, હું દસ ટકા ઓછા કરીશ. રોકડા કે કાર્ડ?', hi: 'ठीक है, मैं दस प्रतिशत कम कर दूँगा। नक़द या कार्ड?', ok: '\\b(cash|card|upi|pay|online|phone)\\b', try: ['Can I pay by card?', 'Cash, please.'] } ] },
{ id: 'doctor', icon: '🩺', en: 'At the doctor', gu: 'ડૉક્ટર પાસે', hi: 'डॉक्टर के पास', steps: [
  { say: 'Please sit down. What is the problem?', gu: 'બેસો. શું તકલીફ છે?', hi: 'बैठिए। क्या तकलीफ़ है?', ok: '\\b(have|pain|fever|hurts?|cough|cold|headache|feeling|feel|sick|stomach|well|tired)\\b', try: ['I have a fever.', 'My stomach hurts.'] },
  { say: 'I am sorry to hear that. Since when?', gu: 'સાંભળીને દુઃખ થયું. ક્યારથી?', hi: 'सुनकर दुख हुआ। कब से?', ok: '\\b(since|for|yesterday|today|days?|week|morning|night|last|hours?)\\b', try: ['Since yesterday.', 'For three days.'] },
  { say: 'Do you have a cough too?', gu: 'શું તમને ખાંસી પણ છે?', hi: 'क्या आपको खाँसी भी है?', ok: '\\b(yes|no|not|little|have|do)\\b', try: ['Yes, I have a cough.', 'No, I do not.'] },
  { say: 'Are you taking any medicine?', gu: 'શું તમે કોઈ દવા લો છો?', hi: 'क्या आप कोई दवा ले रहे हैं?', ok: '\\b(yes|no|not|taking|take|medicine|tablets?)\\b', try: ['No, I am not taking any medicine.', 'Yes, I take one tablet every day.'] },
  { say: 'You should rest and drink a lot of water. Any questions?', gu: 'તમારે આરામ કરવો અને ઘણું પાણી પીવું. કોઈ સવાલ?', hi: 'आपको आराम करना और ख़ूब पानी पीना चाहिए। कोई सवाल?', ok: '\\b(no|yes|thank|thanks|can|when|should|what|how|doctor|work)\\b', try: ['No, thank you, doctor.', 'When can I go to work?'] } ] },
{ id: 'way', icon: '🗺️', en: 'Asking the way', gu: 'રસ્તો પૂછવો', hi: 'रास्ता पूछना', steps: [
  { say: 'You look lost. Where do you want to go?', gu: 'તમે રસ્તો ભૂલ્યા લાગો છો. ક્યાં જવું છે?', hi: 'लगता है आप रास्ता भूल गए। कहाँ जाना है?', ok: '\\b(go|station|airport|hotel|hospital|bus|market|where|want|to|bank|temple)\\b', try: ['I want to go to the station.', 'Excuse me, where is the hotel?'] },
  { say: 'Go straight and turn left at the bank. Do you understand?', gu: 'સીધા જાઓ અને બૅન્ક પાસે ડાબે વળો. સમજાયું?', hi: 'सीधे जाइए और बैंक के पास बाएँ मुड़िए। समझ गए?', ok: '\\b(yes|no|sorry|again|slowly|understand|straight|left|okay|ok|repeat)\\b', try: ['Sorry, could you say that again?', 'Yes, straight and then left.'] },
  { say: 'It takes ten minutes to walk. Do you want a taxi?', gu: 'ચાલતા દસ મિનિટ લાગે. ટૅક્સી જોઈએ છે?', hi: 'पैदल दस मिनट लगते हैं। टैक्सी चाहिए?', ok: '\\b(yes|no|walk|taxi|much|please|rickshaw|bus)\\b', try: ['No, I will walk.', 'How much is a taxi?'] },
  { say: 'Is this your first time in this city?', gu: 'શું તમે આ શહેરમાં પહેલી વાર આવ્યા છો?', hi: 'क्या आप इस शहर में पहली बार आए हैं?', ok: '\\b(yes|no|first|second|came|come|live|time|visited)\\b', try: ['Yes, this is my first time.', 'No, I came here last year.'] },
  { say: 'I hope you like it! Have a good day.', gu: 'આશા છે તમને ગમશે! તમારો દિવસ સારો જાય.', hi: 'आशा है आपको पसंद आएगा! आपका दिन शुभ हो।', ok: '\\b(thank|thanks|you|bye|too|good|day)\\b', try: ['Thank you for your help!', 'Thank you. You too!'] } ] },
{ id: 'job', icon: '💼', en: 'Job interview', gu: 'નોકરીનો ઇન્ટરવ્યૂ', hi: 'नौकरी का इंटरव्यू', steps: [
  { say: 'Good morning. Please tell me about yourself.', gu: 'સુપ્રભાત. તમારા વિશે કહો.', hi: 'सुप्रभात। अपने बारे में बताइए।', ok: "\\b(i|my|am|i'm|name|from|work)\\b", try: ['My name is Ravi and I am from Gujarat.', 'I am an engineer from Surat.'] },
  { say: 'How many years of experience do you have?', gu: 'તમને કેટલાં વર્ષનો અનુભવ છે?', hi: 'आपको कितने साल का अनुभव है?', ok: '\\b(years?|months?|no|experience|have|fresher|\\d+)\\b', try: ['I have two years of experience.', 'I am a fresher.'] },
  { say: 'What are you good at?', gu: 'તમે શેમાં સારા છો?', hi: 'आप किस काम में अच्छे हैं?', ok: '\\b(good|can|am|learn|work|know|sales|computers?|team|people)\\b', try: ['I am good at working with people.', 'I learn new things quickly.'] },
  { say: 'Why do you want this job?', gu: 'તમને આ નોકરી કેમ જોઈએ છે?', hi: 'आपको यह नौकरी क्यों चाहिए?', ok: '\\b(because|want|like|learn|company|work|need|to|for)\\b', try: ['Because I want to learn and grow.', 'I like this kind of work.'] },
  { say: 'Thank you. When can you start?', gu: 'આભાર. તમે ક્યારે શરૂ કરી શકો?', hi: 'धन्यवाद। आप कब शुरू कर सकते हैं?', ok: '\\b(can|start|from|tomorrow|monday|next|month|week|today|now|soon|after|immediately)\\b', try: ['I can start next Monday.', 'I can start from next month.'] } ] }
];

// Mistakes Gujarati and Hindi speakers often make. Each: what to find, how to fix it, why.
const MISTAKES = [
  [/\bI (is|are)\b/i, 'I am', 'I સાથે am આવે.', 'I के साथ am आता है।'],
  [/\b(he|she|it) (am|are)\b/i, '$1 is', 'He / She / It સાથે is આવે.', 'He / She / It के साथ is आता है।'],
  [/\b(you|we|they) (am|is)\b/i, '$1 are', 'You / We / They સાથે are આવે.', 'You / We / They के साथ are आता है।'],
  [/\b(he|she|it) (have)\b/i, '$1 has', 'He / She / It સાથે has આવે.', 'He / She / It के साथ has आता है।'],
  [/\b(I|you|we|they) has\b/i, '$1 have', 'I / You / We / They સાથે have આવે.', 'I / You / We / They के साथ have आता है।'],
  [/\b(he|she|it) (don't|do not)\b/i, "$1 doesn't", 'He / She / It સાથે doesn’t આવે.', 'He / She / It के साथ doesn’t आता है।'],
  [/\b(he|she) (go|do)\b/i, '$1 $2es', 'He / She સાથે es લાગે: goes, does.', 'He / She के साथ es लगता है: goes, does.'],
  [/\b(he|she) (work|live|like|want|eat|play|read|speak|need|come|drink)\b/i, '$1 $2s', 'He / She સાથે કામના શબ્દને s લાગે.', 'He / She के साथ क्रिया में s लगता है।'],
  [/\bdid(n't| not) went\b/i, 'did$1 go', 'did પછી મૂળ શબ્દ આવે: go.', 'did के बाद मूल शब्द आता है: go.'],
  [/\bam agree\b/i, 'agree', '“I agree” પૂરતું છે, am ન જોઈએ.', '“I agree” काफ़ी है, am नहीं चाहिए।'],
  [/\bI am (work|live|like|want|have|go|need)\b/i, 'I $1', 'રોજની વાતમાં am વગર: I work.', 'रोज़ की बात में am के बिना: I work.'],
  [/\bmy name (am|are)\b/i, 'my name is', 'My name સાથે is આવે.', 'My name के साथ is आता है।'],
  [/\bmy name (?!is\b|was\b)([a-z]+)$/i, 'my name is $1', 'વચ્ચે is જોઈએ: My name is …', 'बीच में is चाहिए: My name is …'],
  [/\b(can|will|should) (?:to )(\w+)/i, '$1 $2', 'can / will / should પછી to ન આવે.', 'can / will / should के बाद to नहीं आता।'],
  [/\bam (engineer)\b/i, 'am an $1', 'કામની આગળ a / an આવે.', 'काम से पहले a / an आता है।'],
  [/\bam (student|teacher|doctor|driver|nurse|farmer|manager|fresher|housewife|shopkeeper)\b/i, 'am a $1', 'કામની આગળ a / an આવે.', 'काम से पहले a / an आता है।'],
  [/\bmyself (\w+)/i, 'I am $1', 'ઓળખાણમાં Myself નહીં, I am કહો.', 'परिचय में Myself नहीं, I am कहें।'],
  [/\bsince (one|two|three|four|five|\d+) (days?|weeks?|months?|years?)\b/i, 'for $1 $2', 'કેટલો સમય એ માટે for, ક્યારથી એ માટે since.', 'कितना समय, इसके लिए for; कब से, इसके लिए since.'],
  [/\bmore (better|bigger|cheaper)\b/i, '$1', '$1 માં “વધારે” આવી જ જાય છે, more ન જોઈએ.', '$1 में “ज़्यादा” आ ही जाता है, more नहीं चाहिए।']
];

// Other right ways to write the same thing in English, for the writing questions.
// app.js already allows he/she, short forms (I'm, don't), a missing "please" and small spelling slips.
const ALSO = {
  'Hello': ['hi', 'namaste'], 'Friend': ['buddy'], 'Thank you': ['thanks'], 'Sorry': ['excuse me', 'pardon'], 'Mother': ['mom', 'mum', 'mummy'], 'Father': ['dad', 'papa'],
  'Vegetable': ['vegetables', 'veggies'], 'Fruit': ['fruits'], 'Shop': ['store'], 'Price': ['cost', 'rate'], 'Buy': ['purchase'], 'Expensive': ['costly'], 'Bag': ['carry bag'],
  'Road': ['way', 'street'], 'Near': ['close', 'nearby'], 'Work': ['do work'], 'Office': ['the office'], 'Help': ['assistance'], 'Salary': ['pay'], 'Start': ['begin'], 'Finish': ['complete'],
  'Soon': ['quickly', 'fast', 'early'], 'Wait': ['to wait'], 'Speak': ['talk'], 'Cook': ['make food'], 'Wake up': ['get up', 'wake'], 'Hundred': ['one hundred', 'a hundred', '100'], 'Visit': ['meet'],
  'My name is Ravi.': ['i am ravi'], 'I am from Gujarat.': ['i come from gujarat'], 'I am fine.': ['i am good', 'i am well', 'i am ok', 'i am okay'],
  'Nice to meet you.': ['it is nice to meet you', 'glad to meet you', 'happy to meet you', 'pleased to meet you', 'i am happy to meet you'],
  'I have two brothers.': ['i have got two brothers'], 'She has one son.': ['she has a son'], 'This is my mother.': ['she is my mother'],
  'We are a happy family.': ['we are happy family'], 'My sister lives in Surat.': ['my sister stays in surat'],
  'I drink tea every day.': ['i drink tea daily', 'every day i drink tea'], 'I would like some water.': ['i want some water', 'i need some water', 'i want a little water', 'i would like a little water'],
  'The food is very good.': ['food is very nice', 'food is very tasty', 'the food is very delicious', 'the food is great'], 'Please give me salt.': ['please give me some salt', 'please pass me the salt', 'please pass the salt'],
  'Are you hungry?': ['do you feel hungry', 'are you feeling hungry'], "It is seven o'clock.": ['it is seven', 'it is 7', "it is 7 o'clock"], 'What time is it?': ['what is the time', 'what is the time now', 'what time is it now'],
  'I wake up at six.': ["i wake up at six o'clock", 'i get up at six', "i get up at six o'clock", 'i wake up at 6', 'i get up at 6'], 'I have a meeting on Friday.': ['my meeting is on friday', 'on friday i have a meeting'],
  'See you tomorrow.': ['we will meet tomorrow', 'i will see you tomorrow', 'let us meet tomorrow'], 'Today is Monday.': ['it is monday today', 'it is monday'],
  'I go to work by bus.': ['i go to work by the bus', 'i take the bus to work'], 'He goes to school.': ['he goes to the school'], 'I do not eat meat.': ['i do not eat non veg'],
  'We watch TV at night.': ['we watch television at night', 'at night we watch tv', 'we watch tv in the night'],
  'How much is this?': ['how much does this cost', 'what is the price of this', 'how much is it', 'how much does it cost', 'what is the price'], 'It is too expensive.': ['it is very expensive', 'this is very expensive', 'this is too expensive', 'it is too costly', 'it is very costly'],
  'I want to buy a shirt.': ['i have to buy a shirt', 'i need to buy a shirt', 'i would like to buy a shirt'], 'Do you have a bigger size?': ['do you have a big size', 'do you have a large size', 'do you have a larger size'],
  'Can I pay by card?': ['can i pay with card', 'can i pay with a card', 'may i pay by card'], 'Where is the station?': ['where is the railway station', 'where is the train station'],
  'Turn left here.': ['turn left from here', 'take a left here', 'take left from here', 'go left from here'], 'Go straight, please.': ['go straight ahead'], 'The train is late.': ['the train is running late', 'the train is delayed'],
  'I need a ticket to Mumbai.': ['i want a ticket to mumbai', 'i need one ticket to mumbai', 'i want one ticket to mumbai', 'i need a ticket for mumbai', 'i want a ticket for mumbai', 'i would like a ticket to mumbai', 'i need a mumbai ticket', 'i want a mumbai ticket'],
  'I have a fever.': ['i have got a fever'], 'I am not feeling well.': ['i am not well', 'i do not feel well', 'i am not feeling good', 'my health is not good'],
  'Take this medicine twice a day.': ['take this medicine two times a day', 'take this medicine two times in a day', 'take this medicine twice in a day', 'take this medicine twice daily'], 'My head hurts.': ['my head is hurting', 'i have a headache', 'my head is paining'],
  'You should rest.': ['you should take rest', 'you should take a rest', 'you should get some rest', 'you need to rest', 'you must rest'], 'Please call a doctor.': ['please call the doctor'],
  'I work in an office.': ['i work in the office', 'i work at an office'], 'Can you help me?': ['could you help me', 'will you help me'], 'I am busy now.': ['i am busy right now', 'i am busy', 'right now i am busy', 'now i am busy', 'i am busy at the moment'],
  'I will send it today.': ['i will send this today', 'today i will send it'], 'Please explain it again.': ['please explain again', 'please explain this again', 'please explain me again', 'please explain it to me again'],
  'I went to the market.': ['i had gone to the market'], 'We saw a movie.': ['we watched a movie', 'we saw a film', 'we watched a film', 'we have seen a movie'], 'I did not go there.': ['i had not gone there'],
  'She was at home.': ['she was home', 'she was in the house', 'she was at the house'], 'I will call you tomorrow.': ['tomorrow i will call you', 'i will phone you tomorrow'],
  'I am going to learn English.': ['i will learn english', 'i am going to study english'], 'It will rain today.': ['today it will rain', 'it is going to rain today'], 'We will not be late.': ['we are not going to be late'],
  'I do not understand.': ['i did not understand', 'i do not get it', 'i am not able to understand', 'i cannot understand', 'i do not understand it'], 'Please speak slowly.': ['please talk slowly', 'speak slower'],
  'I think you are right.': ['i think that you are right', 'i feel you are right', 'i feel that you are right', 'i think you are correct'], 'I like it because it is easy.': ['i like this because it is easy', 'i like this because this is easy', 'i like that because it is easy'],
  'Could you say that again?': ['can you say that again', 'will you say that again', 'could you say it again', 'can you say it again', 'will you say it again', 'would you say that again', 'could you repeat that', 'can you repeat that'],
  'I can speak English now.': ['now i can speak english'], 'What is your name?': ['what is your good name'], 'Do you have a brother?': ['do you have any brother', 'do you have any brothers', 'have you got a brother'],
  'Where does your sister live?': ['where does your sister stay'], 'Would you like some tea?': ['will you have some tea', 'would you like tea', 'will you take some tea', 'would you like a little tea', 'will you have a little tea', 'do you want some tea'],
  'Is the food good?': ['is the food nice', 'is the food tasty'], 'What day is it today?': ['which day is it today', 'what day is today', 'which day is today', 'what is the day today', 'what day is it'], 'When do you wake up?': ['when do you get up', 'what time do you wake up', 'what time do you get up'],
  'How do you go to work?': ['how do you get to work'], 'How much is this shirt?': ['how much does this shirt cost', 'what is the price of this shirt', 'how much is the shirt'], 'Can I help you?': ['may i help you'], 'Cash or card?': ['cash or by card'],
  'Excuse me, where is the station?': ['sorry where is the station', 'where is the station', 'excuse me where is the railway station', 'excuse me where is the train station'], 'When does the train leave?': ['when will the train leave', 'what time does the train leave', 'when does the train depart'],
  'Is it far?': ['is that far', 'is it far away'], 'What is the problem?': ['what is your problem', 'what is the matter', 'what is wrong', 'what happened', 'what problem do you have'],
  'Since when do you have a fever?': ['since when have you had a fever', 'how long have you had a fever', 'since when are you having a fever'], 'How do you feel now?': ['how are you feeling now', 'now how do you feel', 'how are you now'],
  'What do you do?': ['what work do you do', 'what is your job', 'what is your work', 'which work do you do'], 'Are you free now?': ['are you free right now', 'are you free'], 'What did you do yesterday?': ['yesterday what did you do'],
  'Did you see the movie?': ['did you watch the movie', 'did you see the film', 'did you watch the film', 'have you seen the movie', 'did you see a movie', 'did you watch a movie'], 'What will you do tomorrow?': ['what are you going to do tomorrow', 'what are you doing tomorrow', 'tomorrow what will you do'],
  'Do you understand?': ['did you understand', 'have you understood', 'do you get it'], 'Why do you learn English?': ['why are you learning english', 'why do you study english'], 'What do you think?': ['what do you feel', 'what is your opinion'],
  'When will you finish?': ['when will you complete it', 'when will you finish it', 'when will you complete'], 'Will you come with me?': ['are you coming with me', 'would you come with me'], 'What do you want to eat?': ['what would you like to eat']
};
