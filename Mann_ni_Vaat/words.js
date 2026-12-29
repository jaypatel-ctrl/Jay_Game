// The secrets. Each entry is English|Gujarati|Hindi. A secret is sent as its place in the list, so add new ones at the end.
// Every category has one or more kinds. Both players always get a secret of the same kind, and both see which kind it is.
const WORDS = {
  filmy: {
    actor: `Shah Rukh Khan|શાહરૂખ ખાન|शाहरुख़ ख़ान
Salman Khan|સલમાન ખાન|सलमान ख़ान
Aamir Khan|આમિર ખાન|आमिर ख़ान
Amitabh Bachchan|અમિતાભ બચ્ચન|अमिताभ बच्चन
Akshay Kumar|અક્ષય કુમાર|अक्षय कुमार
Ajay Devgn|અજય દેવગણ|अजय देवगन
Hrithik Roshan|ઋતિક રોશન|ऋतिक रोशन
Ranbir Kapoor|રણબીર કપૂર|रणबीर कपूर
Ranveer Singh|રણવીર સિંહ|रणवीर सिंह
Shahid Kapoor|શાહિદ કપૂર|शाहिद कपूर
Varun Dhawan|વરુણ ધવન|वरुण धवन
Kartik Aaryan|કાર્તિક આર્યન|कार्तिक आर्यन
Vicky Kaushal|વિકી કૌશલ|विक्की कौशल
Ayushmann Khurrana|આયુષ્માન ખુરાના|आयुष्मान खुराना
Rajkummar Rao|રાજકુમાર રાવ|राजकुमार राव
Saif Ali Khan|સૈફ અલી ખાન|सैफ़ अली ख़ान
Sunny Deol|સની દેઓલ|सनी देओल
Sanjay Dutt|સંજય દત્ત|संजय दत्त
Govinda|ગોવિંદા|गोविंदा
Anil Kapoor|અનિલ કપૂર|अनिल कपूर
Jackie Shroff|જેકી શ્રોફ|जैकी श्रॉफ
Tiger Shroff|ટાઇગર શ્રોફ|टाइगर श्रॉफ
Suniel Shetty|સુનિલ શેટ્ટી|सुनील शेट्टी
Paresh Rawal|પરેશ રાવલ|परेश रावल
Pankaj Tripathi|પંકજ ત્રિપાઠી|पंकज त्रिपाठी
Nawazuddin Siddiqui|નવાઝુદ્દીન સિદ્દીકી|नवाज़ुद्दीन सिद्दीक़ी
Rajpal Yadav|રાજપાલ યાદવ|राजपाल यादव
Boman Irani|બોમન ઈરાની|बोमन ईरानी
Rajinikanth|રજનીકાંત|रजनीकांत
Prabhas|પ્રભાસ|प्रभास
Allu Arjun|અલ્લુ અર્જુન|अल्लू अर्जुन
Ram Charan|રામ ચરણ|राम चरण`,
    actress: `Deepika Padukone|દીપિકા પાદુકોણ|दीपिका पादुकोण
Alia Bhatt|આલિયા ભટ્ટ|आलिया भट्ट
Katrina Kaif|કેટરિના કૈફ|कैटरीना कैफ़
Kareena Kapoor|કરીના કપૂર|करीना कपूर
Priyanka Chopra|પ્રિયંકા ચોપરા|प्रियंका चोपड़ा
Aishwarya Rai|ઐશ્વર્યા રાય|ऐश्वर्या राय
Madhuri Dixit|માધુરી દીક્ષિત|माधुरी दीक्षित
Kajol|કાજોલ|काजोल
Juhi Chawla|જુહી ચાવલા|जूही चावला
Rani Mukerji|રાની મુખર્જી|रानी मुखर्जी
Preity Zinta|પ્રીતિ ઝિન્ટા|प्रीति ज़िंटा
Karisma Kapoor|કરિશ્મા કપૂર|करिश्मा कपूर
Raveena Tandon|રવીના ટંડન|रवीना टंडन
Shilpa Shetty|શિલ્પા શેટ્ટી|शिल्पा शेट्टी
Hema Malini|હેમા માલિની|हेमा मालिनी
Rekha|રેખા|रेखा
Jaya Bachchan|જયા બચ્ચન|जया बच्चन
Anushka Sharma|અનુષ્કા શર્મા|अनुष्का शर्मा
Shraddha Kapoor|શ્રદ્ધા કપૂર|श्रद्धा कपूर
Kriti Sanon|કૃતિ સેનન|कृति सेनन
Kiara Advani|કિયારા અડવાણી|कियारा आडवाणी
Janhvi Kapoor|જાહ્નવી કપૂર|जाह्नवी कपूर
Sara Ali Khan|સારા અલી ખાન|सारा अली ख़ान
Rashmika Mandanna|રશ્મિકા મંદાના|रश्मिका मंदाना
Tamannaah Bhatia|તમન્ના ભાટિયા|तमन्ना भाटिया
Kangana Ranaut|કંગના રનૌત|कंगना रनौत
Vidya Balan|વિદ્યા બાલન|विद्या बालन
Taapsee Pannu|તાપસી પન્નુ|तापसी पन्नू`,
    film: `Sholay|શોલે|शोले
Dilwale Dulhania Le Jayenge|દિલવાલે દુલ્હનિયા લે જાયેંગે|दिलवाले दुल्हनिया ले जाएंगे
3 Idiots|3 ઇડિયટ્સ|3 इडियट्स
Dangal|દંગલ|दंगल
Lagaan|લગાન|लगान
Hera Pheri|હેરા ફેરી|हेरा फेरी
Golmaal|ગોલમાલ|गोलमाल
Welcome|વેલકમ|वेलकम
Dhoom|ધૂમ|धूम
Don|ડોન|डॉन
Krrish|ક્રિશ|कृष
Kabhi Khushi Kabhie Gham|કભી ખુશી કભી ગમ|कभी ख़ुशी कभी ग़म
Kuch Kuch Hota Hai|કુછ કુછ હોતા હૈ|कुछ कुछ होता है
Hum Aapke Hain Koun|હમ આપકે હૈં કૌન|हम आपके हैं कौन
Hum Saath Saath Hain|હમ સાથ સાથ હૈં|हम साथ साथ हैं
Border|બોર્ડર|बॉर्डर
Gadar|ગદર|ग़दर
Chak De India|ચક દે ઇન્ડિયા|चक दे इंडिया
Taare Zameen Par|તારે ઝમીન પર|तारे ज़मीन पर
PK|પીકે|पीके
Bajrangi Bhaijaan|બજરંગી ભાઈજાન|बजरंगी भाईजान
Drishyam|દૃશ્યમ|दृश्यम
Bhool Bhulaiyaa|ભૂલ ભુલૈયા|भूल भुलैया
Stree|સ્ત્રી|स्त्री
Munna Bhai MBBS|મુન્નાભાઈ MBBS|मुन्ना भाई MBBS
Zindagi Na Milegi Dobara|ઝિંદગી ના મિલેગી દોબારા|ज़िंदगी ना मिलेगी दोबारा
Pathaan|પઠાન|पठान
Jawan|જવાન|जवान
Baahubali|બાહુબલી|बाहुबली
KGF|KGF|KGF
Pushpa|પુષ્પા|पुष्पा
RRR|RRR|RRR`,
  },
  cricket: {
    player: `Sachin Tendulkar|સચિન તેંડુલકર|सचिन तेंदुलकर
M S Dhoni|એમ એસ ધોની|एम एस धोनी
Virat Kohli|વિરાટ કોહલી|विराट कोहली
Rohit Sharma|રોહિત શર્મા|रोहित शर्मा
Jasprit Bumrah|જસપ્રીત બુમરાહ|जसप्रीत बुमराह
Hardik Pandya|હાર્દિક પંડ્યા|हार्दिक पंड्या
Ravindra Jadeja|રવીન્દ્ર જાડેજા|रवींद्र जडेजा
Axar Patel|અક્ષર પટેલ|अक्षर पटेल
Shubman Gill|શુભમન ગિલ|शुभमन गिल
Rishabh Pant|રિષભ પંત|ऋषभ पंत
K L Rahul|કે એલ રાહુલ|के एल राहुल
Suryakumar Yadav|સૂર્યકુમાર યાદવ|सूर्यकुमार यादव
Shreyas Iyer|શ્રેયસ ઐયર|श्रेयस अय्यर
Mohammed Shami|મોહમ્મદ શમી|मोहम्मद शमी
Mohammed Siraj|મોહમ્મદ સિરાજ|मोहम्मद सिराज
Kuldeep Yadav|કુલદીપ યાદવ|कुलदीप यादव
Yuzvendra Chahal|યુઝવેન્દ્ર ચહલ|युज़वेंद्र चहल
Ravichandran Ashwin|રવિચંદ્રન અશ્વિન|रविचंद्रन अश्विन
Yuvraj Singh|યુવરાજ સિંહ|युवराज सिंह
Virender Sehwag|વીરેન્દ્ર સેહવાગ|वीरेंद्र सहवाग
Rahul Dravid|રાહુલ દ્રવિડ|राहुल द्रविड़
Sourav Ganguly|સૌરવ ગાંગુલી|सौरव गांगुली
Gautam Gambhir|ગૌતમ ગંભીર|गौतम गंभीर
Kapil Dev|કપિલ દેવ|कपिल देव
Sunil Gavaskar|સુનીલ ગાવસ્કર|सुनील गावस्कर
Anil Kumble|અનિલ કુંબલે|अनिल कुंबले
Zaheer Khan|ઝહીર ખાન|ज़हीर ख़ान
Harbhajan Singh|હરભજન સિંહ|हरभजन सिंह
Irfan Pathan|ઇરફાન પઠાણ|इरफ़ान पठान
Smriti Mandhana|સ્મૃતિ મંધાના|स्मृति मंधाना
Harmanpreet Kaur|હરમનપ્રીત કૌર|हरमनप्रीत कौर
Chris Gayle|ક્રિસ ગેઇલ|क्रिस गेल
A B de Villiers|એ બી ડી વિલિયર્સ|ए बी डी विलियर्स
Ricky Ponting|રિકી પોન્ટિંગ|रिकी पोंटिंग
Steve Smith|સ્ટીવ સ્મિથ|स्टीव स्मिथ
David Warner|ડેવિડ વોર્નર|डेविड वॉर्नर
Pat Cummins|પેટ કમિન્સ|पैट कमिंस
Shane Warne|શેન વોર્ન|शेन वॉर्न
Muttiah Muralitharan|મુથૈયા મુરલીધરન|मुथैया मुरलीधरन
Lasith Malinga|લસિથ મલિંગા|लसिथ मलिंगा
Kane Williamson|કેન વિલિયમસન|केन विलियमसन
Ben Stokes|બેન સ્ટોક્સ|बेन स्टोक्स
Rashid Khan|રાશિદ ખાન|राशिद ख़ान`,
  },
  food: {
    dish: `Fafda|ફાફડા|फाफड़ा
Jalebi|જલેબી|जलेबी
Khaman|ખમણ|खमण
Dhokla|ઢોકળા|ढोकला
Khandvi|ખાંડવી|खांडवी
Thepla|થેપલા|थेपला
Khakhra|ખાખરા|खाखरा
Undhiyu|ઊંધિયું|उंधियू
Handvo|હાંડવો|हांडवो
Dabeli|દાબેલી|दाबेली
Sev usal|સેવ ઉસળ|सेव उसल
Locho|લોચો|लोचो
Gathiya|ગાંઠિયા|गांठिया
Dal dhokli|દાળ ઢોકળી|दाल ढोकली
Khichdi|ખીચડી|खिचड़ी
Kadhi|કઢી|कढ़ी
Bajra rotlo|બાજરાનો રોટલો|बाजरे की रोटी
Ringan no olo|રીંગણનો ઓળો|बैंगन का भरता
Vada pav|વડાપાંઉ|वड़ा पाव
Pav bhaji|પાઉંભાજી|पाव भाजी
Pani puri|પાણીપુરી|पानी पूरी
Bhel|ભેળ|भेल
Samosa|સમોસા|समोसा
Kachori|કચોરી|कचौरी
Bhajiya|ભજીયા|पकौड़े
Masala dosa|મસાલા ઢોસા|मसाला डोसा
Idli|ઇડલી|इडली
Chole bhature|છોલે ભટૂરે|छोले भटूरे
Paneer tikka|પનીર ટિક્કા|पनीर टिक्का
Biryani|બિરયાની|बिरयानी
Pizza|પિઝા|पिज़्ज़ा
Burger|બર્ગર|बर्गर
Sandwich|સેન્ડવિચ|सैंडविच
Noodles|નૂડલ્સ|नूडल्स
Momos|મોમોઝ|मोमोज़
Gulab jamun|ગુલાબજાંબુ|गुलाब जामुन
Rasgulla|રસગુલ્લા|रसगुल्ला
Shrikhand|શ્રીખંડ|श्रीखंड
Mohanthal|મોહનથાળ|मोहनथाल
Kaju katli|કાજુ કતરી|काजू कतली
Ice cream|આઈસક્રીમ|आइसक्रीम
Aamras|કેરીનો રસ|आमरस
Chaas|છાશ|छाछ
Tea|ચા|चाय`,
  },
  place: {
    gujarat: `Ahmedabad|અમદાવાદ|अहमदाबाद
Surat|સુરત|सूरत
Vadodara|વડોદરા|वडोदरा
Rajkot|રાજકોટ|राजकोट
Bhavnagar|ભાવનગર|भावनगर
Jamnagar|જામનગર|जामनगर
Gandhinagar|ગાંધીનગર|गांधीनगर
Junagadh|જૂનાગઢ|जूनागढ़
Girnar|ગિરનાર|गिरनार
Sasan Gir|સાસણ ગીર|सासण गिर
Somnath|સોમનાથ|सोमनाथ
Dwarka|દ્વારકા|द्वारका
Porbandar|પોરબંદર|पोरबंदर
Bhuj|ભુજ|भुज
White Rann of Kutch|કચ્છનું સફેદ રણ|कच्छ का सफ़ेद रण
Statue of Unity|સ્ટેચ્યૂ ઓફ યુનિટી|स्टैच्यू ऑफ़ यूनिटी
Saputara|સાપુતારા|सापुतारा
Ambaji|અંબાજી|अंबाजी
Pavagadh|પાવાગઢ|पावागढ़
Dakor|ડાકોર|डाकोर
Palitana|પાલિતાણા|पालीताणा
Modhera Sun Temple|મોઢેરા સૂર્યમંદિર|मोढेरा सूर्य मंदिर
Rani ki Vav, Patan|રાણકી વાવ, પાટણ|रानी की वाव, पाटन
Lothal|લોથલ|लोथल
Kankaria Lake|કાંકરિયા તળાવ|कांकरिया झील
Shivrajpur Beach|શિવરાજપુર બીચ|शिवराजपुर बीच
Anand|આણંદ|आणंद
Vapi|વાપી|वापी`,
    india: `Mumbai|મુંબઈ|मुंबई
Delhi|દિલ્હી|दिल्ली
Goa|ગોવા|गोवा
Diu|દીવ|दीव
Daman|દમણ|दमन
Mount Abu|માઉન્ટ આબુ|माउंट आबू
Udaipur|ઉદયપુર|उदयपुर
Jaipur|જયપુર|जयपुर
Jaisalmer|જેસલમેર|जैसलमेर
Manali|મનાલી|मनाली
Shimla|શિમલા|शिमला
Ladakh|લદ્દાખ|लद्दाख
Kashmir|કાશ્મીર|कश्मीर
Taj Mahal, Agra|તાજમહેલ, આગ્રા|ताजमहल, आगरा
Varanasi|વારાણસી|वाराणसी
Ayodhya|અયોધ્યા|अयोध्या
Mathura|મથુરા|मथुरा
Haridwar|હરિદ્વાર|हरिद्वार
Rishikesh|ઋષિકેશ|ऋषिकेश
Kedarnath|કેદારનાથ|केदारनाथ
Vaishno Devi|વૈષ્ણોદેવી|वैष्णो देवी
Amritsar|અમૃતસર|अमृतसर
Kolkata|કોલકાતા|कोलकाता
Darjeeling|દાર્જિલિંગ|दार्जिलिंग
Chennai|ચેન્નઈ|चेन्नई
Bengaluru|બેંગલુરુ|बेंगलुरु
Hyderabad|હૈદરાબાદ|हैदराबाद
Kerala|કેરળ|केरल
Kanyakumari|કન્યાકુમારી|कन्याकुमारी
Tirupati|તિરુપતિ|तिरुपति
Shirdi|શિરડી|शिरडी
Lonavala|લોનાવાલા|लोनावला
Nathdwara|નાથદ્વારા|नाथद्वारा
Andaman|અંદમાન|अंडमान`,
    country: `India|ભારત|भारत
USA|અમેરિકા|अमेरिका
Canada|કેનેડા|कनाडा
England|ઇંગ્લેન્ડ|इंग्लैंड
Australia|ઓસ્ટ્રેલિયા|ऑस्ट्रेलिया
New Zealand|ન્યૂઝીલેન્ડ|न्यूज़ीलैंड
Dubai (UAE)|દુબઈ (UAE)|दुबई (UAE)
Singapore|સિંગાપોર|सिंगापुर
Thailand|થાઇલેન્ડ|थाईलैंड
Malaysia|મલેશિયા|मलेशिया
Indonesia|ઇન્ડોનેશિયા|इंडोनेशिया
Maldives|માલદીવ|मालदीव
Sri Lanka|શ્રીલંકા|श्रीलंका
Nepal|નેપાળ|नेपाल
Bhutan|ભૂતાન|भूटान
Pakistan|પાકિસ્તાન|पाकिस्तान
Bangladesh|બાંગ્લાદેશ|बांग्लादेश
China|ચીન|चीन
Japan|જાપાન|जापान
Russia|રશિયા|रूस
Germany|જર્મની|जर्मनी
France|ફ્રાન્સ|फ़्रांस
Italy|ઇટાલી|इटली
Switzerland|સ્વિટ્ઝર્લેન્ડ|स्विट्ज़रलैंड
Spain|સ્પેન|स्पेन
Egypt|ઇજિપ્ત|मिस्र
South Africa|દક્ષિણ આફ્રિકા|दक्षिण अफ़्रीका
Kenya|કેન્યા|केन्या
Brazil|બ્રાઝિલ|ब्राज़ील
Afghanistan|અફઘાનિસ્તાન|अफ़ग़ानिस्तान`,
  },
  home: {
    thing: `Rolling pin|વેલણ|बेलन
Tawa|તવી|तवा
Pressure cooker|કૂકર|कुकर
Tongs|ચીપિયો|चिमटा
Knife|ચપ્પુ|चाकू
Spoon|ચમચી|चम्मच
Plate|થાળી|थाली
Glass|ગ્લાસ|गिलास
Mixer|મિક્સર|मिक्सर
Gas stove|ગેસનો ચૂલો|गैस चूल्हा
Fridge|ફ્રિજ|फ्रिज
Microwave|માઇક્રોવેવ|माइक्रोवेव
Lighter|લાઇટર|लाइटर
Water pot|માટલું|मटका
Broom|સાવરણી|झाड़ू
Mop|પોતું|पोछा
Bucket|ડોલ|बाल्टी
Mug|ડબલું|मग
Soap|સાબુ|साबुन
Toothbrush|ટૂથબ્રશ|टूथब्रश
Comb|કાંસકો|कंघी
Mirror|અરીસો|आईना
Towel|ટુવાલ|तौलिया
Washing machine|વોશિંગ મશીન|वॉशिंग मशीन
Iron|ઇસ્ત્રી|इस्त्री
Fan|પંખો|पंखा
AC|એસી|एसी
TV|ટીવી|टीवी
Remote|રિમોટ|रिमोट
Mobile charger|મોબાઇલ ચાર્જર|मोबाइल चार्जर
Bulb|બલ્બ|बल्ब
Clock|ઘડિયાળ|घड़ी
Sofa|સોફા|सोफ़ा
Chair|ખુરશી|कुर्सी
Bed|પલંગ|पलंग
Pillow|ઓશીકું|तकिया
Blanket|ધાબળો|कंबल
Swing|હીંચકો|झूला
Cupboard|કબાટ|अलमारी
Curtain|પડદો|पर्दा
Umbrella|છત્રી|छाता
Lock|તાળું|ताला
Scissors|કાતર|कैंची
Needle and thread|સોય દોરો|सुई धागा
Dustbin|કચરાપેટી|कूड़ेदान
Ladder|નિસરણી|सीढ़ी`,
  },
};
for (const kinds of Object.values(WORDS)) for (const k in kinds) kinds[k] = kinds[k].split('\n').map(l => { const [en, gu, hi] = l.split('|'); return { en, gu, hi }; });

// Ready-made questions. They are sent as their place in the list too, so each phone shows them in its own language.
const READY = {
  star: `Over 50 years old?|50 વર્ષથી મોટી ઉંમર છે?|उम्र 50 साल से ज़्यादा है?
From a film family?|ફિલ્મી પરિવારમાંથી છે?|फ़िल्मी परिवार से है?
Married?|લગ્ન થયેલા છે?|शादी हो चुकी है?
Works in South films?|સાઉથની ફિલ્મોમાં કામ કર્યું છે?|साउथ की फ़िल्मों में काम किया है?
Known for comedy?|કોમેડી માટે જાણીતું નામ છે?|कॉमेडी के लिए मशहूर है?
Famous before 2000?|2000 પહેલાથી પ્રખ્યાત છે?|2000 से पहले से मशहूर है?
Known for dance?|ડાન્સ માટે જાણીતું નામ છે?|डांस के लिए मशहूर है?
Do you like this star?|તમને આ કલાકાર ગમે છે?|क्या आपको यह कलाकार पसंद है?`,
  film: `Released before 2000?|2000 પહેલા આવી હતી?|2000 से पहले आई थी?
Is it a comedy?|કોમેડી ફિલ્મ છે?|कॉमेडी फ़िल्म है?
Is a Khan the hero?|હીરો કોઈ ખાન છે?|हीरो कोई ख़ान है?
Lots of fighting?|બહુ મારામારી છે?|बहुत मारधाड़ है?
Is it a love story?|લવ સ્ટોરી છે?|लव स्टोरी है?
Is it about sport?|રમતગમત પર છે?|खेल पर है?
Did it get a part 2?|બીજો ભાગ આવ્યો છે?|दूसरा भाग आया है?
Is it a South film?|સાઉથની ફિલ્મ છે?|साउथ की फ़िल्म है?`,
  cricket: `From India?|ભારતના ખેલાડી છે?|भारत से है?
Mainly bats?|મુખ્ય કામ બેટિંગ છે?|मुख्य काम बल्लेबाज़ी है?
Mainly bowls?|મુખ્ય કામ બોલિંગ છે?|मुख्य काम गेंदबाज़ी है?
Still playing?|હજી રમે છે?|अभी भी खेलते हैं?
Has been captain?|કેપ્ટન રહી ચૂક્યા છે?|कप्तान रह चुके हैं?
Left-handed?|ડાબા હાથે રમે છે?|बाएँ हाथ से खेलते हैं?
From Gujarat?|ગુજરાતના છે?|गुजरात से है?
Keeps wicket?|વિકેટકીપર છે?|विकेटकीपर है?`,
  food: `Is it sweet?|ગળ્યું છે?|मीठा है?
Is it fried?|તળેલું છે?|तला हुआ है?
Is it Gujarati?|ગુજરાતી વાનગી છે?|गुजराती व्यंजन है?
Eaten hot?|ગરમ ખવાય?|गरम खाते हैं?
Sold on street carts?|લારી પર મળે?|ठेले पर मिलता है?
Eaten at breakfast?|સવારના નાસ્તામાં ખવાય?|सुबह के नाश्ते में खाते हैं?
Do you drink it?|પીવાય એવું છે?|पीने की चीज़ है?
Is it spicy?|તીખું છે?|तीखा है?`,
  place: `Is it by the sea?|દરિયા કિનારે છે?|समुद्र के किनारे है?
Is it in the hills?|પહાડ પર છે?|पहाड़ पर है?
Famous for a temple?|મંદિર માટે પ્રખ્યાત છે?|मंदिर के लिए मशहूर है?
Is it a big city?|મોટું શહેર છે?|बड़ा शहर है?
Is it in the north?|ઉત્તર બાજુ છે?|उत्तर की तरफ़ है?
Is it in the south?|દક્ષિણ બાજુ છે?|दक्षिण की तरफ़ है?
Have you been there?|તમે ત્યાં ગયા છો?|आप वहाँ गए हैं?
Did kings live there?|ત્યાં રાજાનો મહેલ કે કિલ્લો છે?|वहाँ राजा का महल या क़िला है?`,
  country: `Is it in Asia?|એશિયામાં છે?|एशिया में है?
Is it in Europe?|યુરોપમાં છે?|यूरोप में है?
Next to India?|ભારતની બાજુમાં છે?|भारत के पड़ोस में है?
Bigger than India?|ભારતથી મોટો દેશ છે?|भारत से बड़ा देश है?
Plays world cup cricket?|ક્રિકેટ વર્લ્ડ કપ રમે છે?|क्रिकेट वर्ल्ड कप खेलता है?
Is it very cold?|બહુ ઠંડી પડે છે?|बहुत ठंड पड़ती है?
Is English the main language?|મુખ્ય ભાષા અંગ્રેજી છે?|मुख्य भाषा अंग्रेज़ी है?
Would you go for a holiday?|તમે ત્યાં ફરવા જાઓ?|आप वहाँ घूमने जाएँगे?`,
  home: `Is it in the kitchen?|રસોડામાં હોય?|रसोई में होता है?
Does it need electricity?|વીજળીથી ચાલે?|बिजली से चलता है?
Can one hand lift it?|એક હાથે ઊંચકાય?|एक हाथ से उठता है?
Is it metal?|ધાતુનું છે?|धातु का है?
Used every day?|રોજ વપરાય?|रोज़ काम आता है?
Costs over ₹1,000?|₹1,000 થી મોંઘું છે?|₹1,000 से महँगा है?
Is it in the bathroom?|બાથરૂમમાં હોય?|बाथरूम में होता है?
Can you sit or sleep on it?|એના પર બેસાય કે સૂવાય?|उस पर बैठ या सो सकते हैं?`,
  friends: `A boy?|છોકરો છે?|लड़का है?
Older than you?|તમારાથી મોટી ઉંમર છે?|आपसे उम्र में बड़ा है?
Married?|લગ્ન થયેલા છે?|शादी हो चुकी है?
Wears glasses?|ચશ્મા પહેરે છે?|चश्मा पहनता है?
Taller than you?|તમારાથી ઊંચાઈ વધારે છે?|आपसे लंबा है?
Always late?|હંમેશા મોડું કરે છે?|हमेशा देर करता है?
Loves eating?|ખાવાનો શોખ છે?|खाने का शौक़ है?
Lives near you?|તમારી નજીક રહે છે?|आपके पास रहता है?`,
};
for (const k in READY) READY[k] = READY[k].split('\n').map(l => { const [en, gu, hi] = l.split('|'); return { en, gu, hi }; });
const readyFor = (cat, kind) => READY[{ filmy: kind === 'film' ? 'film' : 'star', place: kind === 'country' ? 'country' : 'place' }[cat] || cat] || [];
