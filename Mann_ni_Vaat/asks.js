// What can be asked about a secret, beyond the first 8 ready-made questions of each group in words.js.
// Each line: English|Gujarati|Hindi # words that mean this question when somebody types it # who it is true for.
// Words: separated by commas, spelled in any easy Latin way (bot.js compares by sound, also with Gujarati and Hindi letters). Two words together must both be there. "!" turns the meaning round.
// True for: kind: yes / not sure / no. Names can be shortened to any part that fits only one secret; * is everybody else. Without a * everybody else is a no.
// A line that starts with ~ is understood when typed but not offered as a button. @kind offers it for that kind only.
const FIRST = { // words for the first 8 questions of words.js, in the same order
  star: ['', 'film family,filmi parivar,filmy family,khandan,star kid,nepo,nepotism,papa actor,father actor,pita actor,mummy actress,parivar mathi,family mathi,film parivar', 'lagna,lagn,lagan,parnela,parneli,married,marriage,shadi,shaadi,shadishuda,wife,husband,patni,pati,vivah,!kunvara,!kunvari,!single,!unmarried,!bachelor,!kuvara', 'south,tamil,telugu,sauth,tollywood', 'comedy,comedian,funny,hasave,hasve,hasavse,ramuji,comic,hansata,mazak,hasy', 'juna,juni,junu,old,purana,purani,90s,2000 pehla,2000 pela,before 2000,!nava,!navi,!new generation', 'dance,dancer,nach,nache,nachta,naachta,garba', 'game,gamta,gamti,pasand,favourite,favorite,like,fan'],
  film: ['2000 pehla,2000 pela,before 2000,juni,junu,old,purani,!navi,!new,!latest', 'comedy,funny,hasave,hasve,hasavse,hasvani,ramuji,hasna,hasy,hansi,mazak', 'khan', 'action,ekshan,eksan,fight,maramari,mardhad,fighting,ladai,marpit', 'love,romantic,romance,prem,pyar,pyaar,love story,prem kahani', 'sport,sports,ramat,khel,cricket,hockey,kusti', 'part 2,part,bijo bhag,sequel,bhag,dusra,series', 'south,tamil,telugu,sauth,kannada,tollywood'],
  cricket: ['india,indian,bharat,bhartiya,bharatiya,hindustan,!foreign,!videsh,!videshi,!foreigner,!bahar', 'batsman,batting,batter,bat,ballebaj,ballebaz,run banave', 'bowler,bowling,boling,gendbaz,wicket le', 'still playing,haji rame,haju rame,atyare rame,current,active,abhi khelta,playing now,hal rame,!retire,!retired,!retirement,!nivrut,!sanyas', 'captain,captaincy,kaptan,sukani', 'left,lefty,dabodi,daba,dabo,left hand,baye,baen,!right hand,!jamna,!jamno', 'gujarat,gujarati,saurashtra,gujju', 'keeper,keeping,wicketkeeper,wicket keeper,kiper'],
  food: ['sweet,mithai,galyu,gadyu,galu,mithi,mithu,mitha,meetha,dessert,sweet dish,khand,!namkeen,!kharu,!farsi', 'fried,fry,talelu,tarelu,talel,tala,tel,oil', 'gujarati,gujarat,gujju,kathiyawadi', 'hot,garam,garma garam', 'lari,street,road side,stall,bajar,laari,rekdi,thela par,street food', 'breakfast,nasto,nasta,savare,savar,subah,morning', 'drink,piva,pivay,piya,pivanu,pina,peena,peene,juice,liquid,pravahi', 'spicy,tikhu,tikha,tikhi,teekha,tikhat,marcha,chatpatu,mirchi'],
  place: ['sea,dariya,dariyo,beach,samudra,samundar,dariya kinare', 'hill,hills,mountain,pahad,parvat,dungar,pahadi,hill station,uncha', 'temple,mandir,dham,yatra,jatra,tirth,dharmik,bhagvan,darshan,religious,devsthan', 'big city,city,motu shaher,moti city,shaher,sheher,shahar,metro,!gam,!gamdu,!village,!nanu', 'north,uttar', 'south,dakshin', 'gaya cho,gaya cho tame,been there,visited,joyu che,jai avya', 'palace,mahel,mahal,killo,kila,fort,raja,king,rajvadu'],
  country: ['asia', 'europe,yurop', 'neighbour,neighbor,padosi,padoshi,bajuma,baju ma,najik,border,sarhad,pados', 'bigger than india,bharat thi moto,india thi moto,bharat karta moto,india karta moto,bharat karta,india karta,india se bada,moto desh,bada desh,big,motu,mota,!nano,!small,!chota', 'cricket,world cup', 'cold,thandi,thand,thandu,baraf,snow,!garmi,!hot,!garam', 'english,angreji,angrezi', 'holiday,farva,ghumva,vacation,trip,ghumne,tour'],
  home: ['kitchen,rasoda,rasodu,rasoi,rasodama,cooking,randhva,rasoi ma', 'electric,electricity,light,vijli,bijli,current,power,plug,switch', 'one hand,ek hath,hathma,hath ma,upadi,uchaki,hanchki,halku,light weight,uthavi,!vajandar,!bhare,!heavy', 'metal,dhatu,lokhand,steel,iron,loha,stainless,aluminium', 'daily,roj,roz,every day,everyday,darroj,har roj', '1000,mongu,monghu,mehnga,costly,expensive,!sastu,!sasta,!cheap', 'bathroom,bath room,nahva,toilet,nahane', 'sit,sleep,sui,besi,sui javay,besay,besva,suvay,suva,baith,sone,aram'],
};
const ASKS = {
  star: `Does action films?|એક્શન ફિલ્મો કરે છે?|एक्शन फ़िल्में करते हैं? # action,ekshan,eksan,fight,maramari,fighting,stunt # actor: Shah Rukh, Salman, Akshay, Ajay, Hrithik, Sunny, Sanjay, Jackie, Tiger, Suniel, Amitabh, Rajini, Prabhas, Allu, Ram Charan / Ranveer, Varun, Vicky, Anil, Shahid, Saif, Aamir, Ranbir; actress: Katrina / Deepika, Priyanka, Kangana, Taapsee
Gujarati?|ગુજરાતી છે?|गुजराती है? # gujarati,gujarat,gujju # actor: Paresh, Jackie; actress:
Worked in Hollywood?|હોલિવૂડમાં કામ કર્યું છે?|हॉलीवुड में काम किया है? # hollywood,english film,foreign film,videsh # actor: Amitabh, Anil, Rajini / Nawaz; actress: Priyanka, Deepika, Aishwarya, Alia
Been a TV host or judge?|ટીવી શોમાં હોસ્ટ કે જજ છે?|टीवी शो में होस्ट या जज है? # tv,television,host,judge,reality show,big boss,bigg boss,kbc # actor: Salman, Amitabh, Shah Rukh, Akshay, Aamir, Ranveer, Anil, Govinda, Suniel, Ayushmann, Hrithik / *; actress: Shilpa, Madhuri, Karisma, Raveena, Kajol, Kareena, Priyanka / *
Been in politics?|રાજકારણમાં છે કે હતા?|राजनीति में हैं या थे? # politics,rajkaran,rajniti,neta,mp,bjp,congress,election,chutni,sansad # actor: Amitabh, Govinda, Sunny, Paresh / Rajini, Sanjay; actress: Hema, Jaya, Rekha, Kangana
Won a National Award?|નેશનલ એવોર્ડ મળ્યો છે?|नेशनल अवॉर्ड मिला है? # award,national award,puraskar # actor: Amitabh, Akshay, Ajay, Saif, Ayushmann, Vicky, Rajkummar, Shah Rukh, Paresh, Pankaj, Allu, Anil, Nawaz, Sunny / Aamir, Salman; actress: Alia, Kriti, Vidya, Kangana, Raveena, Rekha, Rani, Priyanka, Karisma
Has children?|બાળકો છે?|बच्चे हैं? # children,child,kids,balak,balako,chokra,chokran,chokru,chokro,chokri,bachche,bacche,dikro,dikri,son,daughter,father che,mother che,mummy,papa # actor: * // Salman, Tiger, Kartik, Prabhas; actress: * // Shraddha, Janhvi, Sara, Rashmika, Tamannaah, Kangana, Vidya, Taapsee, Rekha, Kriti
Still doing new films?|હજી નવી ફિલ્મો કરે છે?|अभी भी नई फ़िल्में करते हैं? # still acting,haji film,haju film,atyare film,navi film,active,abhi film,!retire,!retired # actor: * // Govinda; actress: * / Preity, Karisma, Juhi, Raveena, Anushka, Jaya, Aishwarya, Rekha / Hema
Played a villain?|વિલનનો રોલ કર્યો છે?|विलेन का रोल किया है? # villain,vilan,negative,khalnayak,gunda # actor: Shah Rukh, Sanjay, Ranveer, Saif, Jackie, Paresh, Nawaz, Akshay, Ajay, Boman, Suniel, Pankaj, Hrithik, Aamir, Rajini / * / Prabhas; actress: Kajol, Priyanka, Juhi / *
Very tall?|ઊંચાઈ બહુ છે?|बहुत लंबा क़द है? # tall,unchai,uncho,unchi,lambu,lamba,lambi,height,6 foot,!nani height,!thingnu,!short # actor: Amitabh, Prabhas, Suniel / * / Aamir; actress: Deepika, Katrina, Anushka, Kriti / * / Rani, Jaya
Owns an IPL team?|IPL ટીમના માલિક છે કે હતા?|IPL टीम के मालिक हैं या थे? # ipl,cricket team,team,kkr,cricket # actor: Shah Rukh; actress: Preity, Juhi, Shilpa
~Do they sing?|ગીત ગાય છે?|गाना गाते हैं? # sing,singer,gay che,gayak,git gay,song,gana # actor: Amitabh, Ayushmann, Salman / *; actress: Shraddha, Priyanka, Alia / *
~A woman?|સ્ત્રી છે?|महिला है? # woman,female,lady,girl,stri,mahila,ladki,aurat,!man,!boy,!purush,!ladka,!gents # actor: ; actress: *
~Alive?|જીવે છે?|ज़िंदा हैं? # alive,jive,jivta,jivit,jinda,zinda,!dead,!mari gaya,!guzar gaya,!avsan,!died # actor: *; actress: *
~Punjabi?|પંજાબી છે?|पंजाबी है? # punjabi,panjabi,punjab # actor: Akshay, Ajay, Hrithik, Ranbir, Shahid, Varun, Vicky, Ayushmann, Sunny, Anil / Shah Rukh, Ranveer, Sanjay, Govinda, Rajkummar; actress: Kareena, Karisma, Raveena, Juhi, Kriti, Taapsee, Priyanka / Anushka, Janhvi, Sara, Kiara
~Marathi?|મરાઠી છે?|मराठी है? # marathi,maharashtra # actor: / Rajini, Jackie; actress: Madhuri / Shraddha, Kajol
~Famous?|પ્રખ્યાત છે?|मशहूर है? # famous,superstar,star,jaanita,popular,number one # actor: *; actress: *
~From Bollywood?|બોલિવૂડના છે?|बॉलीवुड से हैं? # bollywood,hindi film # actor: * // Rajini, Prabhas, Allu, Ram Charan; actress: * / Rashmika, Tamannaah`,
  film: `Is Shah Rukh in it?|શાહરૂખ છે એમાં?|शाहरुख़ है उसमें? # shahrukh,srk,sharukh,shah rukh # film: Dilwale, Kabhi, Kuch, Chak, Pathaan, Jawan / Don
Is Salman in it?|સલમાન છે એમાં?|सलमान है उसमें? # salman # film: Aapke, Saath, Bajrangi, Kuch, Pathaan
Is Aamir in it?|આમિર છે એમાં?|आमिर है उसमें? # aamir,amir # film: Idiots, Dangal, Lagaan, Taare, PK
Is Akshay in it?|અક્ષય કુમાર છે એમાં?|अक्षय कुमार है उसमें? # akshay # film: Hera, Welcome, Bhool / Stree
Is Amitabh in it?|અમિતાભ છે એમાં?|अमिताभ है उसमें? # amitabh,bachchan,big b # film: Sholay, Kabhi / Don
Is Hrithik in it?|ઋતિક છે એમાં?|ऋतिक है उसमें? # hrithik,ritik,rutvik,hritik # film: Krrish, Kabhi, Zindagi / Dhoom
Is there a ghost?|ભૂતની વાત છે?|भूत की बात है? # ghost,bhut,bhoot,horror,darvani,dar,chudel,scary,bik # film: Bhool, Stree
A true story?|સાચી વાર્તા પર છે?|सच्ची कहानी पर है? # true,real,sachi,sacchi,asli,sachi ghatna # film: Dangal, Border / Chak, Gadar, RRR, Lagaan
About a family?|કુટુંબની વાત છે?|परिवार की कहानी है? # family,parivar,kutumb,gharna,lagna # film: Kabhi, Aapke, Saath, Dangal, Drishyam, Dilwale / Taare, Baahubali, Gadar, Bajrangi, Kuch
Does it make you cry?|રડાવે એવી છે?|रुलाने वाली है? # cry,radave,radva,emotional,sad,rona,rulaye,dukhi # film: Taare, Kabhi, Kuch, Bajrangi / * / Golmaal, Welcome, Hera, Dhoom
Is the hero a thief or gangster?|હીરો ચોર કે ગુંડો છે?|हीरो चोर या गुंडा है? # chor,thief,gangster,gundo,gunda,don,smuggler,criminal,chori # film: Dhoom, Don, Pushpa, KGF, Munna / Sholay, Welcome, Jawan, Drishyam
More than one hero?|એકથી વધારે હીરો છે?|एक से ज़्यादा हीरो हैं? # two hero,be hero,be hiro,do hero,do hiro,multi,ek thi vadhare,dosti,friends,mitro,dosto,friendship,2 hero # film: Sholay, Idiots, Hera, Golmaal, Welcome, Dhoom, Kabhi, Saath, Border, Zindagi, RRR / Kuch, Baahubali, Stree
About kings or old times?|રાજા કે જૂના જમાનાની વાત છે?|राजा या पुराने ज़माने की कहानी है? # raja,king,juna jamana,itihas,history,british,angrej,period # film: Baahubali, Lagaan, RRR / Gadar, Border
About school or college?|સ્કૂલ કે કૉલેજની વાત છે?|स्कूल या कॉलेज की कहानी है? # school,college,student,bhantar,study,teacher,doctor,exam # film: Idiots, Taare, Munna, Kuch / Kabhi
About India and Pakistan?|ભારત-પાકિસ્તાનની વાત છે?|भारत-पाकिस्तान की कहानी है? # pakistan,war,yudh,army,desh bhakti,deshbhakti,soldier,patriotic,sena # film: Border, Gadar, Bajrangi / Pathaan
~Is Ajay Devgn in it?|અજય દેવગણ છે એમાં?|अजय देवगन है उसमें? # ajay,devgan,devgn # film: Golmaal, Drishyam / RRR
~Went to the Oscars?|ઓસ્કાર સુધી ગઈ હતી?|ऑस्कर तक गई थी? # oscar,award # film: Lagaan, RRR / Taare
~A Hindi film?|હિન્દી ફિલ્મ છે?|हिंदी फ़िल्म है? # hindi,bollywood # film: * // Baahubali, KGF, Pushpa, RRR
~A big hit?|સુપરહિટ હતી?|सुपरहिट थी? # hit,superhit,blockbuster,famous,flop nathi,chali,!flop # film: *`,
  cricket: `All-rounder?|ઓલરાઉન્ડર છે?|ऑलराउंडर है? # all rounder,allrounder,alrounder,banne kare # player: Hardik, Jadeja, Axar, Yuvraj, Kapil, Irfan, Stokes, Ashwin / Sachin, Sehwag, Harmanpreet, Rashid, Cummins, Gayle
Fast bowler?|ફાસ્ટ બોલર છે?|तेज़ गेंदबाज़ है? # fast,fast bowler,pace,tej,zadpi # player: Bumrah, Hardik, Shami, Siraj, Kapil, Zaheer, Irfan, Cummins, Malinga, Stokes
Spinner?|સ્પિનર છે?|स्पिनर है? # spin,spinner,leg spin # player: Jadeja, Axar, Kuldeep, Chahal, Ashwin, Kumble, Harbhajan, Shane, Murali, Rashid / Yuvraj, Sehwag, Sachin, Gayle
Opens the batting?|ઓપનિંગ કરે છે?|ओपनिंग करते हैं? # open,opener,opening,first batting,pehla batting # player: Sachin, Rohit, Gill, K L, Sehwag, Gambhir, Gavaskar, Smriti, Gayle, Warner, Ganguly / Dravid, Virat, Pant
Won a World Cup?|વર્લ્ડ કપ જીત્યા છે?|वर्ल्ड कप जीता है? # world cup,worldcup,vishv cup,cup jitya # player: Sachin, Dhoni, Virat, Rohit, Bumrah, Hardik, Jadeja, Axar, Suryakumar, Siraj, Kuldeep, Chahal, Pant, Ashwin, Yuvraj, Sehwag, Gambhir, Kapil, Gavaskar, Zaheer, Harbhajan, Irfan, Smriti, Harmanpreet, Ponting, Smith, Warner, Cummins, Shane, Murali, Malinga, Stokes, Gayle / Gill
Played for Mumbai Indians?|મુંબઈ ઇન્ડિયન્સમાં રમ્યા છે?|मुंबई इंडियंस में खेले हैं? # mumbai indians,mi,mumbai team # player: Sachin, Rohit, Bumrah, Hardik, Suryakumar, Harbhajan, Malinga, Zaheer, Yuvraj, Ponting, Chahal, Harmanpreet / Axar
Played for Chennai (CSK)?|ચેન્નઈ (CSK) માં રમ્યા છે?|चेन्नई (CSK) में खेले हैं? # csk,chennai # player: Dhoni, Jadeja, Ashwin, Harbhajan, Murali, Stokes
Played for Bangalore (RCB)?|બેંગ્લોર (RCB) માં રમ્યા છે?|बेंगलुरु (RCB) में खेले हैं? # rcb,bangalore,bengaluru,benglor # player: Virat, Siraj, Gayle, Villiers, Chahal, Yuvraj, Dravid, Kumble, K L, Smriti
Famous for big sixes?|છગ્ગા માટે પ્રખ્યાત છે?|छक्कों के लिए मशहूर है? # six,sixer,chagga,chakka,sixes,hitter # player: Dhoni, Rohit, Hardik, Pant, Suryakumar, Yuvraj, Sehwag, Gayle, Villiers / * / Dravid, Bumrah, Siraj, Chahal, Shami, Kuldeep, Murali
From Mumbai?|મુંબઈના છે?|मुंबई से है? # mumbai,bombay # player: Sachin, Rohit, Suryakumar, Shreyas, Gavaskar / Zaheer, Smriti
Married?|લગ્ન થયેલા છે?|शादी हो चुकी है? # lagna,lagn,lagan,parnela,married,marriage,shadi,shaadi,shadishuda,vivah,!kunvara,!single,!unmarried # player: * / Hardik, Chahal, Kuldeep, Rashid / Gill, Pant, Siraj, Shreyas, Smriti, Harmanpreet
Wife from films?|પત્ની ફિલ્મી છે?|पत्नी फ़िल्मी है? # wife actress,patni,wife,bairi,film star,heroine,biwi # player: Virat, Harbhajan, K L, Zaheer, Yuvraj / Hardik
~Played in the IPL?|IPL માં રમ્યા છે?|IPL में खेले हैं? # ipl # player: * // Kapil, Gavaskar, Smriti, Harmanpreet
~Scored a hundred for the country?|દેશ માટે સદી મારી છે?|देश के लिए शतक मारा है? # century,sadi,hundred,shatak,100 marya,so run # player: Sachin, Dhoni, Virat, Rohit, Hardik, Jadeja, Gill, Pant, K L, Suryakumar, Shreyas, Yuvraj, Sehwag, Dravid, Ganguly, Gambhir, Kapil, Gavaskar, Smriti, Harmanpreet, Gayle, Villiers, Ponting, Smith, Warner, Williamson, Stokes, Ashwin, Irfan, Kumble, Harbhajan
~Been a coach?|કોચ રહ્યા છે?|कोच रहे हैं? # coach,trainer,mentor # player: Dravid, Gambhir, Kumble, Ponting, Kapil / Zaheer, Malinga, Ganguly, Dhoni, Yuvraj, Shane, Murali, Gayle, Villiers, Irfan, Harbhajan, Sachin, Gavaskar
~Famous?|પ્રખ્યાત છે?|मशहूर है? # famous,star,popular,superstar # player: *
~From Australia?|ઓસ્ટ્રેલિયાના છે?|ऑस्ट्रेलिया से है? # australia,australian,aussie # player: Ponting, Smith, Warner, Cummins, Shane
~From England?|ઇંગ્લેન્ડના છે?|इंग्लैंड से है? # england # player: Stokes
~From South Africa?|દક્ષિણ આફ્રિકાના છે?|दक्षिण अफ़्रीका से है? # south africa,africa # player: Villiers
~From the West Indies?|વેસ્ટ ઇન્ડીઝના છે?|वेस्ट इंडीज़ से है? # west indies,windies # player: Gayle
~From Sri Lanka?|શ્રીલંકાના છે?|श्रीलंका से है? # lanka,srilanka # player: Murali, Malinga
~From New Zealand?|ન્યૂઝીલેન્ડના છે?|न्यूज़ीलैंड से है? # new zealand,newzealand,kiwi # player: Williamson
~From Pakistan?|પાકિસ્તાનના છે?|पाकिस्तान से है? # pakistan,pakistani # player:
~A woman player?|મહિલા ખેલાડી છે?|महिला खिलाड़ी है? # woman,women,female,lady,ladies,mahila,stri,girl,ladki,!man,!purush,!boy,!gents # player: Smriti, Harmanpreet
~From Delhi?|દિલ્હીના છે?|दिल्ली से है? # delhi # player: Virat, Sehwag, Gambhir / Pant
~From Punjab?|પંજાબના છે?|पंजाब से है? # punjab,panjab,punjabi,sardar,sikh # player: Yuvraj, Harbhajan, Harmanpreet, Gill / Kapil`,
  food: `Made with gram flour?|ચણાના લોટનું બને?|बेसन से बनता है? # besan,chana,chana no lot,gram flour,lot # dish: Fafda, Khaman, Khandvi, Gathiya, Bhajiya, Mohanthal, Kadhi / Dhokla, Locho, Handvo, Vada, Sev, Dal
Has milk, curd or cheese?|દૂધ, દહીં કે ચીઝ હોય?|दूध, दही या चीज़ होता है? # dudh,milk,dahi,curd,cheese,paneer,doodh,malai,mavo,ghee # dish: Kadhi, Rasgulla, Shrikhand, Paneer, Ice, Chaas, Tea, Gulab, Pizza / Mohanthal, Pav bhaji, Burger, Sandwich, Handvo, Dhokla, Khandvi
From the south?|સાઉથ ઇન્ડિયન છે?|साउथ इंडियन है? # south,madrasi,south indian # dish: Masala, Idli
From abroad?|વિદેશી વાનગી છે?|विदेशी खाना है? # foreign,videshi,videsh,chinese,italian,bahar,!indian,!desi,!bhartiya,!india,!bharat # dish: Pizza, Burger, Sandwich, Noodles, Momos / Ice, Tea
Punjabi?|પંજાબી છે?|पंजाबी है? # punjabi,panjabi,punjab # dish: Chole, Paneer / Samosa
Eaten cold?|ઠંડું ખવાય?|ठंडा खाते हैं? # cold,thandu,thanda,thandi,fridge,freeze # dish: Shrikhand, Ice, Aamras, Chaas, Rasgulla / Kaju, Bhel, Pani
Has bread or pav?|પાઉં કે બ્રેડ હોય?|पाव या ब्रेड होता है? # pav,bread,bun,pau # dish: Dabeli, Vada, Pav bhaji, Sev, Burger, Sandwich
Made with rice?|ચોખાનું બને?|चावल से बनता है? # rice,chokha,bhat,chawal,chaval # dish: Khichdi, Biryani, Idli, Masala, Dhokla, Handvo
Has potato?|બટાકા હોય?|आलू होता है? # potato,bataka,bateta,aloo,alu,batata # dish: Dabeli, Vada, Pav bhaji, Pani, Samosa, Masala, Undhiyu / Bhel, Burger, Sandwich, Bhajiya, Sev, Biryani
A full meal?|જમવામાં ખવાય?|खाने में खाते हैं? # lunch,dinner,jamva,jamvama,bapore,bapor,ratre,rat,sanje,sabji,shak,full meal,khane me # dish: Undhiyu, Dal, Khichdi, Kadhi, Bajra, Ringan, Paneer, Biryani, Chole, Pav bhaji / Masala, Handvo, Thepla, Pizza, Aamras, Chaas
Keeps for days?|ઘણા દિવસ સારું રહે?|कई दिन चलता है? # travel,musafari,divas,safar,sukku,dry,keeps,kharab,days # dish: Khakhra, Thepla, Gathiya, Mohanthal, Kaju / Fafda, Gulab, Kachori, Ice
Mostly in winter?|શિયાળામાં ખવાય?|सर्दी में खाते हैं? # winter,shiyala,shiyalo,shiyalama,sardi,uttarayan # dish: Undhiyu, Bajra, Ringan / Tea, Jalebi
Round?|ગોળ આકાર છે?|गोल है? # round,circle,gol akar,gola # dish: Idli, Pani, Gulab, Rasgulla, Vada, Pizza, Burger, Kachori, Khakhra, Thepla, Bajra / Jalebi, Masala, Bhajiya
~Yellow?|પીળું છે?|पीला है? # yellow,pilu,pila,pili,peela # dish: Khaman, Khandvi, Fafda, Gathiya, Kadhi, Khichdi, Aamras / Dhokla, Locho, Jalebi, Bhajiya
~White?|સફેદ છે?|सफ़ेद है? # white,safed,dholu # dish: Idli, Rasgulla, Chaas / Shrikhand, Kaju, Momos, Dhokla, Ice
~Vegetarian?|શાકાહારી છે?|शाकाहारी है? # veg,vegetarian,shakahari,!nonveg,!non veg,!chicken,!mans,!mansahari # dish: * / Biryani, Momos, Burger, Noodles, Pizza, Sandwich
~Eaten with chutney?|ચટણી સાથે ખવાય?|चटनी के साथ खाते हैं? # chatni,chutney,chatani,sauce # dish: Fafda, Khaman, Dhokla, Dabeli, Samosa, Kachori, Vada, Pani, Bhel, Masala, Idli, Bhajiya, Handvo, Locho, Sandwich, Momos / Khandvi, Pizza, Burger, Noodles, Paneer
~Has onion?|ડુંગળી હોય?|प्याज़ होता है? # dungri,dungli,onion,kanda,pyaj,pyaz # dish: Pav bhaji, Dabeli, Bhel, Biryani, Chole, Burger, Sandwich, Sev, Noodles, Masala, Paneer, Ringan / Samosa, Vada, Kachori, Pizza, Momos, Pani
~Made of wheat flour?|ઘઉં કે મેંદાનું બને?|गेहूँ या मैदे से बनता है? # ghau,maida,mendo,wheat,ghaun,gehu # dish: Jalebi, Thepla, Khakhra, Dabeli, Dal, Vada, Pav bhaji, Pani, Samosa, Kachori, Chole, Pizza, Burger, Sandwich, Noodles, Momos / Handvo, Gulab, Sev
~Is it sour?|ખાટું છે?|खट्टा है? # khatu,khatti,khatta,sour,limbu # dish: Kadhi, Khaman, Dhokla, Chaas, Pani / *
~Allowed on a fast?|ઉપવાસમાં ખવાય?|उपवास में खा सकते हैं? # upvas,farali,vrat,fast,ekadashi # dish: / Shrikhand, Chaas, Aamras, Tea, Ice, Kaju
~Eaten at Dussehra?|દશેરાએ ખવાય?|दशहरे पर खाते हैं? # dussehra,dashera,dasera,navratri,tahevar,festival # dish: Fafda, Jalebi / *
~Made at home?|ઘરે બને?|घर पर बनता है? # gharma,ghare,home made,homemade,ghar ma,ghar par # dish: *`,
  place: `In Saurashtra?|સૌરાષ્ટ્રમાં છે?|सौराष्ट्र में है? # saurashtra,kathiyawad,kathiawar,sorath @gujarat # gujarat: Rajkot, Bhavnagar, Jamnagar, Junagadh, Girnar, Sasan, Somnath, Dwarka, Porbandar, Palitana, Shivrajpur; india:
In Kutch?|કચ્છમાં છે?|कच्छ में है? # kutch,kachchh,kachchh,kachh @gujarat # gujarat: Bhuj, Rann of; india:
In Rajasthan?|રાજસ્થાનમાં છે?|राजस्थान में है? # rajasthan,marwad @india # gujarat: ; india: Abu, Udaipur, Jaipur, Jaisalmer, Nathdwara
In Maharashtra?|મહારાષ્ટ્રમાં છે?|महाराष्ट्र में है? # maharashtra @india # gujarat: ; india: Mumbai, Shirdi, Lonavala
Does it snow there?|ત્યાં બરફ પડે?|वहाँ बर्फ़ गिरती है? # snow,baraf,barf,thandi,thand,cold,thandu,!garmi @india # gujarat: ; india: Manali, Shimla, Ladakh, Kashmir, Kedarnath, Vaishno / Darjeeling, Abu
On a river?|નદી કિનારે છે?|नदी के किनारे है? # river,nadi,sabarmati,ganga,narmada # gujarat: Ahmedabad, Surat, Vadodara, Statue, Gandhinagar, Dwarka, Rajkot / Somnath, Patan; india: Delhi, Agra, Varanasi, Ayodhya, Mathura, Haridwar, Rishikesh, Kolkata, Kashmir, Hyderabad, Manali, Ladakh, Kedarnath, Goa, Chennai / Kerala, Tirupati
Has an airport?|એરપોર્ટ છે?|एयरपोर्ट है? # airport,plane,vimaan,flight,viman # gujarat: Ahmedabad, Surat, Vadodara, Rajkot, Bhavnagar, Jamnagar, Porbandar, Bhuj; india: Mumbai, Delhi, Goa, Diu, Udaipur, Jaipur, Jaisalmer, Shimla, Ladakh, Kashmir, Agra, Varanasi, Ayodhya, Amritsar, Kolkata, Chennai, Bengaluru, Hyderabad, Kerala, Tirupati, Shirdi, Andaman / Manali, Haridwar, Rishikesh, Abu, Daman
A capital?|રાજધાની છે?|राजधानी है? # capital,rajdhani,patnagar # gujarat: Gandhinagar; india: Mumbai, Delhi, Jaipur, Shimla, Kolkata, Chennai, Bengaluru, Hyderabad / Kashmir, Ladakh, Daman
Krishna's place?|કૃષ્ણ ભગવાનની જગ્યા છે?|कृष्ण भगवान की जगह है? # krishna,krushna,kanha,ranchhod,dwarkadhish,shrinathji,kano # gujarat: Dwarka, Dakor / Somnath; india: Mathura, Nathdwara
Shiva's place?|મહાદેવની જગ્યા છે?|महादेव की जगह है? # shiv,mahadev,shankar,jyotirling,shiva # gujarat: Somnath / Dwarka, Junagadh, Girnar; india: Kedarnath, Varanasi / Haridwar, Rishikesh
A goddess's place?|માતાજીની જગ્યા છે?|माता जी की जगह है? # mataji,mata,devi,amba,mahakali # gujarat: Ambaji, Pavagadh / Girnar; india: Vaishno / Kolkata, Kanyakumari
A good holiday place?|ફરવા જવાય એવું છે?|घूमने की जगह है? # farva,ghumva,ghumne,tourist,holiday,picnic,vacation,trip,farvanu # gujarat: * / Rajkot, Surat, Vadodara, Bhavnagar, Jamnagar, Gandhinagar, Porbandar / Vapi, Anand; india: *
Desert or salt land?|રણ છે?|रेगिस्तान है? # ran,rann,desert,registan,ret # gujarat: Rann of / Bhuj; india: Jaisalmer
~Lions or a jungle?|સિંહ કે જંગલ છે?|शेर या जंगल है? # sinh,lion,jungle,jangal,sher,forest,prani # gujarat: Sasan, Girnar / Junagadh, Saputara, Pavagadh; india: / Kerala, Andaman
~In Uttar Pradesh?|ઉત્તર પ્રદેશમાં છે?|उत्तर प्रदेश में है? # uttar pradesh,up # gujarat: ; india: Agra, Varanasi, Ayodhya, Mathura
~In Himachal?|હિમાચલમાં છે?|हिमाचल में है? # himachal # gujarat: ; india: Manali, Shimla
~In Uttarakhand?|ઉત્તરાખંડમાં છે?|उत्तराखंड में है? # uttarakhand,uttrakhand # gujarat: ; india: Haridwar, Rishikesh, Kedarnath
~In Punjab?|પંજાબમાં છે?|पंजाब में है? # punjab,panjab # gujarat: ; india: Amritsar
~In Tamil Nadu?|તમિલનાડુમાં છે?|तमिलनाडु में है? # tamil,tamilnadu # gujarat: ; india: Chennai, Kanyakumari
~A lake?|તળાવ છે?|झील है? # lake,talav,jhil,sarovar # gujarat: Kankaria / *; india: Udaipur, Kashmir, Abu, Ladakh / *
~An island?|ટાપુ છે?|टापू है? # island,tapu,bet # gujarat: ; india: Diu, Andaman
~In Gujarat?|ગુજરાતમાં છે?|गुजरात में है? # gujarat # gujarat: *; india:
~In India?|ભારતમાં છે?|भारत में है? # india,bharat # gujarat: *; india: *
~A famous building or statue?|પ્રખ્યાત ઇમારત કે મૂર્તિ છે?|मशहूर इमारत या मूर्ति है? # building,statue,murti,imarat,putlu,monument,vav # gujarat: Statue, Modhera, Patan / *; india: Agra / *`,
  country: `An island?|ચારે બાજુ દરિયો છે?|चारों तरफ़ समुद्र है? # island,tapu,dariya,dariyo,sea,samudra # country: Australia, Zealand, Singapore, Indonesia, Maldives, Lanka, England, Japan
Mostly Muslim?|મુસ્લિમ દેશ છે?|मुस्लिम देश है? # muslim,islam,islamic # country: Dubai, Malaysia, Indonesia, Maldives, Pakistan, Bangladesh, Egypt, Afghanistan
In Africa?|આફ્રિકામાં છે?|अफ़्रीका में है? # africa,afrika # country: Egypt, South, Kenya
In North or South America?|અમેરિકા ખંડમાં છે?|अमेरिका महाद्वीप में है? # america khand,america,amerika # country: USA, Canada, Brazil
Do many Gujaratis live there?|ત્યાં ઘણા ગુજરાતી રહે છે?|वहाँ बहुत गुजराती रहते हैं? # gujarati,gujju,gujarat,indian rahe,bhartiya # country: India, USA, Canada, England, Australia, Zealand, Dubai, Kenya, South / Singapore
Famous for football?|ફૂટબોલ માટે પ્રખ્યાત છે?|फ़ुटबॉल के लिए मशहूर है? # football,futbol,fifa # country: Brazil, Germany, France, Italy, Spain, England / Japan
Is its money worth more than a rupee?|એનું ચલણ રૂપિયાથી મોંઘું છે?|उसकी मुद्रा रुपये से महँगी है? # currency,chalan,rupiya,dollar,paisa,rupee,mudra # country: * / Russia / Indonesia, Japan, Lanka, Nepal, Pakistan, Bangladesh, Kenya, Bhutan, India
A rich country?|પૈસાદાર દેશ છે?|अमीर देश है? # rich,paisadar,amir,ameer,dhanvan,developed,viksit,!garib,!poor # country: USA, Canada, England, Australia, Zealand, Dubai, Singapore, Japan, Germany, France, Italy, Switz, Spain / China, Malaysia, Russia, Brazil, India, Thailand
Has a king or queen?|રાજા કે રાણી છે?|राजा या रानी है? # king,queen,raja,rajashahi,raja rani # country: England, Canada, Australia, Zealand, Thailand, Malaysia, Japan, Spain, Bhutan / Dubai
Famous for beaches?|બીચ માટે પ્રખ્યાત છે?|बीच के लिए मशहूर है? # beach,bich # country: Thailand, Indonesia, Maldives, Lanka, Australia, Brazil, Spain, Italy, Dubai / * / Nepal, Bhutan, Afghanistan, Switz
Won the cricket World Cup?|ક્રિકેટ વર્લ્ડ કપ જીત્યો છે?|क्रिकेट वर्ल्ड कप जीता है? # cup jityo,world cup jitya,world cup won,cup jita,champion # country: India, Australia, England, Pakistan, Lanka
Has nuclear bombs?|અણુ બોમ્બ છે?|परमाणु बम है? # nuclear,atom bomb,bomb,anu bomb,parmanu,army # country: USA, Russia, England, France, China, India, Pakistan
~A very big population?|વસ્તી બહુ મોટી છે?|आबादी बहुत बड़ी है? # vasti,population,abadi,jansankhya # country: India, China, USA, Indonesia, Pakistan, Brazil, Bangladesh, Russia / Japan, Egypt
~Friendly with India?|ભારતનો મિત્ર દેશ છે?|भारत का दोस्त देश है? # friend,mitra,dost,!dushman,!enemy # country: / * / Pakistan
~Is it India?|ભારત પોતે છે?|भारत ही है? # india che,bharat che # country: India`,
  home: `Made of plastic?|પ્લાસ્ટિકનું છે?|प्लास्टिक का है? # plastic # thing: Bucket, Mug, Toothbrush, Comb, Remote, charger, Dustbin / Chair, Mixer, Fridge, Broom, Clock, Lighter, Mop, Fan, TV, AC, Washing
Made of wood?|લાકડાનું છે?|लकड़ी का है? # wood,wooden,lakda,lakdu,lakdanu,lakdi # thing: Rolling, Bed, Swing, Cupboard, Chair, Sofa / Ladder, Mirror
Made of cloth?|કાપડનું છે?|कपड़े का है? # cloth,kapad,kapda,kapdu,kapadnu,fabric # thing: Mop, Towel, Pillow, Blanket, Curtain / Umbrella, Sofa
Used for cleaning?|સાફ કરવા વપરાય?|सफ़ाई के काम आता है? # clean,cleaning,saf,safai,dhova,dhovay,kapda dhova,kapda dhovay,kachro,dhone # thing: Broom, Mop, Soap, Toothbrush, Washing, Dustbin / Bucket, Towel
Does it make noise?|અવાજ કરે?|आवाज़ करता है? # noise,avaj,awaj,sound,avaaj # thing: cooker, Mixer, Washing, Fan, TV, Clock / Swing, Microwave, Fridge, AC
Does it get hot?|ગરમ થાય?|गरम होता है? # hot,garam,heat,aag,fire # thing: Tawa, cooker, Gas, Microwave, Lighter, Iron, Bulb / TV, charger, Mixer
Does it cool?|ઠંડક આપે?|ठंडक देता है? # cool,cold,thandak,thandu,thanda,thandi # thing: Fridge, pot, Fan, AC
Can it cut or prick?|વાગી જાય કે કાપે એવું છે?|काटने या चुभने वाला है? # cut,sharp,kape,kapva,dhardar,dhar,vagi,katne,prick,dangerous # thing: Knife, Scissors, Needle
Bigger than a person?|માણસથી મોટું છે?|इंसान से बड़ा है? # big,motu,mota,moti,size,bada,large,!nanu,!nani,!small,!chota,!chhota # thing: Fridge, Sofa, Bed, Swing, Cupboard, Ladder / Washing, TV, AC, Curtain
Breaks if it falls?|પડે તો ફૂટી જાય?|गिरे तो टूट जाए? # break,breaks,tuti,futi,tute,fute,toot,kach,kachnu,glass nu # thing: Glass, pot, Mirror, Bulb, TV, Clock / Plate, Remote, Microwave
On the wall or ceiling?|ભીંત કે છત પર હોય?|दीवार या छत पर होता है? # wall,bhint,divar,dival,chat,ceiling,latke,latkavelu,upar lagave # thing: Mirror, Fan, AC, TV, Clock, Curtain, Bulb
Used with water?|પાણી સાથે વપરાય?|पानी के साथ काम आता है? # water,pani # thing: Mop, Bucket, Mug, Soap, Washing, pot, Glass, cooker, Toothbrush / Towel, Umbrella
In the bedroom?|બેડરૂમમાં હોય?|बेडरूम में होता है? # bedroom,bed room,suvana,sone ka # thing: Bed, Pillow, Blanket, Cupboard, Fan, AC, Curtain / TV, Mirror, charger, Bulb, Clock
Used while eating?|ખાતી વખતે વપરાય?|खाते समय काम आता है? # eat,khava,khavama,khati,jamva,khane # thing: Spoon, Plate, Glass
Round?|ગોળ છે?|गोल है? # round,gol,circle # thing: Rolling, Tawa, Plate, pot, Clock, Bulb / Glass, Bucket, cooker, Mug
~Put on the gas?|ગેસ પર મુકાય?|गैस पर रखते हैं? # gas par,gas upar,chula par # thing: Tawa, cooker
~In the hall?|હોલમાં હોય?|हॉल में होता है? # hall,drawing room,living room,bethak # thing: Sofa, TV, Swing, Fan, Clock, Curtain, Remote, Chair / Mirror, AC, Bulb
~Runs on a battery?|બેટરી કે સેલથી ચાલે?|बैटरी से चलता है? # battery,cell,sel # thing: Remote, Clock
~Used outside the house?|ઘરની બહાર વપરાય?|घर के बाहर काम आता है? # outside,bahar,varsad,rain # thing: Umbrella, Lock / charger, Ladder, Chair
~Has a door or drawer?|દરવાજો છે એમાં?|दरवाज़ा है उसमें? # door,darvajo,drawer # thing: Fridge, Cupboard, Microwave / Washing`,
};
const BORN = {
  actor: [1965, 1965, 1965, 1942, 1967, 1969, 1974, 1982, 1985, 1981, 1987, 1990, 1988, 1984, 1984, 1970, 1956, 1959, 1963, 1956, 1957, 1990, 1961, 1955, 1976, 1974, 1971, 1959, 1950, 1979, 1982, 1985],
  actress: [1986, 1993, 1983, 1980, 1982, 1973, 1967, 1974, 1967, 1978, 1975, 1974, 1972, 1975, 1948, 1954, 1948, 1988, 1987, 1990, 1991, 1997, 1995, 1996, 1989, 1987, 1979, 1987],
  player: [1973, 1981, 1988, 1987, 1993, 1993, 1988, 1994, 1999, 1997, 1992, 1990, 1994, 1990, 1994, 1994, 1990, 1986, 1981, 1978, 1973, 1972, 1981, 1959, 1949, 1970, 1978, 1980, 1984, 1996, 1989, 1979, 1984, 1974, 1989, 1986, 1993, 1969, 1972, 1983, 1990, 1991, 1998],
};
const MADE = { film: [1975, 1995, 2009, 2016, 2001, 2000, 2006, 2007, 2004, 0, 2006, 2001, 1998, 1994, 1999, 1997, 2001, 2007, 2007, 2014, 2015, 2015, 2007, 2018, 2003, 2011, 2023, 2023, 2015, 2018, 2021, 2022] }; // 0: made twice
const COST = { thing: [80, 400, 1500, 60, 60, 20, 150, 60, 3000, 2500, 20000, 7000, 100, 250, 100, 200, 250, 50, 40, 40, 30, 300, 250, 18000, 900, 2000, 38000, 25000, 300, 500, 100, 400, 25000, 1000, 20000, 300, 900, 8000, 10000, 500, 350, 250, 100, 20, 250, 2000] }; // about, in rupees

const MEANS = {}, TRUE = {}, HIDE = {}; // for every question: the words for it, the facts for each kind, and where it is not offered
for (const g in ASKS) {
  MEANS[g] = FIRST[g].map(w => w.split(',').filter(Boolean)); HIDE[g] = FIRST[g].map(() => '');
  for (const line of ASKS[g].split('\n')) {
    const [text, words, facts] = line.split(' # '), [en, gu, hi] = text.replace(/^~/, '').split('|'), i = READY[g].push({ en, gu, hi }) - 1, [w, only] = (words || '').split(' @');
    MEANS[g][i] = w.split(','); HIDE[g][i] = text[0] === '~' ? 'all' : only ? 'not ' + only : '';
    for (const part of (facts || '').split(';')) {
      const [kind, who = ''] = part.trim().split(/:\s*/), list = Object.values(WORDS).find(k => k[kind])[kind], out = Array(list.length).fill('n'), groups = who.split('/').map(p => p.split(',').map(s => s.trim()).filter(Boolean));
      groups.forEach((names, a) => { if (names.includes('*')) out.fill('y?n'[a]); });
      groups.forEach((names, a) => names.forEach(n => { if (n !== '*') out[list.findIndex(x => x.en.includes(n))] = 'y?n'[a]; }));
      (TRUE[kind] ||= [])[i] = out;
    }
  }
}
const groupOf = (cat, kind) => ({ filmy: kind === 'film' ? 'film' : 'star', place: kind === 'country' ? 'country' : 'place' }[cat] || cat);
const offered = (cat, kind) => readyFor(cat, kind).map((_, i) => i).filter(i => { const x = HIDE[groupOf(cat, kind)]?.[i] || ''; return !x || x === 'not ' + kind; });
