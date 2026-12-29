type Pair = [english: string, hindi: string];
export type Notice = {
  title: Pair;
  summary: Pair;
  sections: [heading: Pair, body: Pair, contact?: boolean][];
};

export const approval: Pair = [
  "Approved by Fatma Hospital on 29 December 2026 · Effective from 29 December 2026",
  "अस्पताल द्वारा 29 दिसंबर 2026 को स्वीकृत · 29 दिसंबर 2026 से प्रभावी",
];

const contact: Notice["sections"][number] = [
  ["Contact information", "संपर्क जानकारी"],
  ["For questions about these pages or a request you submitted, contact Fatma Hospital using the details below.",
   "इन पन्नों या अपने आवेदन के बारे में पूछने के लिए नीचे दिए गए विवरण से फ़ातमा अस्पताल से संपर्क करें।"], true,
];

export const terms: Notice = {
  title: ["Terms and Conditions", "नियम और शर्तें"],
  summary: ["What to expect when you use the website to contact the hospital or request care.",
    "वेबसाइट से अस्पताल से संपर्क करने या सेवा माँगने पर क्या अपेक्षा रखें।"],
  sections: [
    [["Website information", "वेबसाइट की जानकारी"],
     ["Website content gives general information about hospital services. Consult a qualified clinician for personal medical advice. Confirm schedules, service availability and charges with the hospital.",
      "वेबसाइट पर अस्पताल की सेवाओं की सामान्य जानकारी है। व्यक्तिगत चिकित्सा सलाह के लिए योग्य डॉक्टर से मिलें। समय, सेवा की उपलब्धता और शुल्क की पुष्टि अस्पताल से करें।"]],
    [["Emergency requests", "आपातकालीन अनुरोध"],
     ["For immediate assistance, call emergency services or seek urgent care. An online reference confirms receipt of a request. It does not guarantee an ambulance, admission or a response time.",
      "तुरंत सहायता के लिए आपातकालीन सेवा को फ़ोन करें या तत्काल इलाज लें। ऑनलाइन संदर्भ संख्या अनुरोध मिलने की पुष्टि करती है। इससे एम्बुलेंस, भर्ती या उत्तर मिलने के समय की गारंटी नहीं मिलती।"]],
    [["Appointments and lab reports", "अपॉइंटमेंट और लैब रिपोर्ट"],
     ["Wait for staff to confirm your appointment date and time. Staff may need to verify your identity and entitlement to a report before sharing it. Keep your request reference private.",
      "अपॉइंटमेंट की तारीख और समय की पुष्टि कर्मचारियों से करें। रिपोर्ट देने से पहले कर्मचारी आपकी पहचान और रिपोर्ट पाने के अधिकार की जाँच कर सकते हैं। अपनी संदर्भ संख्या निजी रखें।"]],
    [["Using the forms", "फ़ॉर्म का उपयोग"],
     ["Provide accurate contact details and only the information needed for the request. If you act for someone else, make sure you have permission. Do not submit false emergencies or attempt to access another person’s records.",
      "सही संपर्क विवरण और अनुरोध के लिए ज़रूरी जानकारी ही दें। किसी और के लिए अनुरोध करने से पहले अनुमति लें। झूठी आपात सूचना न दें और किसी अन्य व्यक्ति के रिकॉर्ड तक पहुँचने की कोशिश न करें।"]],
    [["Messages and external services", "संदेश और बाहरी सेवाएँ"],
     ["Phone and WhatsApp updates can be delayed or fail. Contact the hospital directly if you need confirmation. External services such as WhatsApp and maps have their own terms. See the Privacy Policy for details about information sharing.",
      "फ़ोन और WhatsApp से सूचना मिलने में देरी हो सकती है या सूचना नहीं भी मिल सकती है। पुष्टि के लिए अस्पताल से सीधे संपर्क करें। WhatsApp और नक्शों जैसी बाहरी सेवाओं की अपनी शर्तें हैं। जानकारी साझा करने के विवरण के लिए गोपनीयता नीति देखें।"]],
    contact,
  ],
};

export const deletion: Notice = {
  title: ["Data Deletion Instructions", "डेटा हटाने का अनुरोध"],
  summary: ["How to ask Fatma Hospital to review and remove information connected to a website request or WhatsApp conversation.",
    "वेबसाइट के अनुरोध या WhatsApp बातचीत से जुड़ी जानकारी की समीक्षा और उसे हटाने के लिए फ़ातमा अस्पताल से कैसे कहें।"],
  sections: [
    [["Send a request", "अनुरोध भेजें"],
     ["Email the hospital using the subject “Data deletion request” or call the hospital and ask for help with deletion. You can also visit the hospital. You do not need a website account.",
      "अस्पताल को “डेटा हटाने का अनुरोध” विषय से ईमेल भेजें या फ़ोन करके डेटा हटाने में सहायता माँगें। आप अस्पताल भी आ सकते हैं। वेबसाइट पर खाते की ज़रूरत नहीं है।"]],
    [["Help us find the record", "रिकॉर्ड ढूँढने में मदद करें"],
     ["Give your name, a way to reach you and the type of request. Include a booking reference or approximate date if available. For WhatsApp, identify the number used and what you want removed. Leave out medical details, identity documents, passwords and one-time codes in your initial message.",
      "अपना नाम, संपर्क का तरीका और अनुरोध का प्रकार बताएँ। उपलब्ध हो तो बुकिंग की संदर्भ संख्या या अनुमानित तारीख दें। WhatsApp के लिए इस्तेमाल किया गया नंबर और क्या हटवाना चाहते हैं, यह बताएँ। पहले संदेश में चिकित्सा विवरण, पहचान पत्र, पासवर्ड या ओटीपी न भेजें।"]],
    [["Review and follow-up", "समीक्षा और आगे की कार्रवाई"],
     ["The hospital may ask for verification before acting. Ask which contact details, request records or message history can be removed and which records need to be kept. Follow up through the same contact channel. If you only want to stop WhatsApp messages, say so in your request.",
      "कार्रवाई से पहले अस्पताल पहचान की पुष्टि माँग सकता है। पूछें कि कौन से संपर्क विवरण, अनुरोध या संदेश हटाए जा सकते हैं और कौन से रिकॉर्ड रखना ज़रूरी है। उसी माध्यम से स्थिति पूछें। यदि आप केवल WhatsApp संदेश बंद करना चाहते हैं तो अपने अनुरोध में यह लिखें।"]],
    [["WhatsApp and device copies", "WhatsApp और डिवाइस पर मौजूद प्रतियाँ"],
     ["Deleting a chat on your phone does not remove the hospital’s separate records. A request to the hospital does not automatically delete copies on devices or records controlled independently by WhatsApp. Use the service’s own controls for those copies.",
      "फ़ोन पर चैट हटाने से अस्पताल के अलग रिकॉर्ड नहीं हटते। अस्पताल को अनुरोध भेजने से डिवाइस पर मौजूद प्रतियाँ या WhatsApp के स्वतंत्र नियंत्रण वाले रिकॉर्ड अपने आप नहीं हटते। उन प्रतियों के लिए संबंधित सेवा के विकल्प इस्तेमाल करें।"]],
    contact,
  ],
};

export const privacy: Notice = {
  title: ["Privacy Policy", "गोपनीयता नीति"],
  summary: ["How Fatma Hospital uses information you share online and how to ask about your data.",
    "फ़ातमा अस्पताल आपकी ऑनलाइन जानकारी का उपयोग कैसे करता है और आप अपने डेटा के बारे में कैसे पूछ सकते हैं।"],
  sections: [
    [["Introduction", "परिचय"],
     ["This notice covers the Fatma Hospital website, online requests and related communications. The information we receive depends on which service you use.",
      "यह सूचना फ़ातमा अस्पताल की वेबसाइट, ऑनलाइन अनुरोधों और उनसे जुड़े संदेशों पर लागू होती है। हमें कौन सी जानकारी मिलती है, यह आपके द्वारा चुनी गई सेवा पर निर्भर करता है।"]],
    [["Information collected", "हम कौन सी जानकारी लेते हैं"],
     ["Enquiries can include your name, phone, email and message. Lab requests may include test details, a date and a reference number. Job applications may include a résumé link. Forms can record your consent, language, submission time and request status. Your browser can save your language choice. The site also uses session cookies for sign-in and network addresses to limit repeated requests.",
      "पूछताछ में नाम, फ़ोन, ईमेल और संदेश शामिल हो सकते हैं। लैब अनुरोध में जाँच का विवरण, तारीख और संदर्भ संख्या तथा नौकरी के आवेदन में बायोडाटा का लिंक हो सकता है। फ़ॉर्म में सहमति, भाषा, आवेदन का समय और स्थिति दर्ज हो सकते हैं। ब्राउज़र आपकी भाषा की पसंद सहेज सकता है। वेबसाइट लॉगिन के लिए सेशन कुकी और बार-बार आने वाले अनुरोध सीमित करने के लिए नेटवर्क पते का उपयोग करती है।"]],
    [["Emergency bookings", "आपातकालीन बुकिंग"],
     ["The emergency form asks for a name, age, mobile number and description of the problem. The hospital records a reference number and alerts the emergency desk. Staff use these details to review the request, contact you and record follow-up. If you need immediate help, call for emergency care without waiting for a message.",
      "आपातकालीन फ़ॉर्म में नाम, उम्र, मोबाइल नंबर और समस्या का विवरण माँगा जाता है। अस्पताल संदर्भ संख्या दर्ज करके आपातकालीन डेस्क को सूचित करता है। कर्मचारी अनुरोध की समीक्षा करने, संपर्क करने और आगे की कार्रवाई दर्ज करने के लिए इन विवरणों का उपयोग करते हैं। तुरंत मदद चाहिए तो संदेश की प्रतीक्षा किए बिना आपातकालीन सेवा को फ़ोन करें।"]],
    [["Appointment bookings", "अपॉइंटमेंट बुकिंग"],
     ["Staff use your contact details, requested service or doctor, preferred date and time, and any reason for the visit you provide to arrange or change an appointment. The reference number helps staff find your request.",
      "कर्मचारी अपॉइंटमेंट तय करने या बदलने के लिए आपके संपर्क विवरण, चुनी हुई सेवा या डॉक्टर, पसंदीदा तारीख और समय तथा आपके बताए गए कारण का उपयोग करते हैं। संदर्भ संख्या से आपका अनुरोध ढूँढने में मदद मिलती है।"]],
    [["WhatsApp notifications and communication", "WhatsApp सूचनाएँ और बातचीत"],
     ["Opening a WhatsApp link can pass a phone number and prepared text to WhatsApp. When you send a message, WhatsApp processes its contents. Staff can prepare updates about requests and record their actions. Emergency notifications are for designated staff contacts. A booking receipt does not confirm that anyone has read a message.",
      "WhatsApp लिंक खोलने पर फ़ोन नंबर और तैयार संदेश WhatsApp को मिल सकते हैं। संदेश भेजने पर WhatsApp उसकी सामग्री संसाधित करता है। कर्मचारी अनुरोध से जुड़े संदेश तैयार कर सकते हैं और अपनी कार्रवाई दर्ज कर सकते हैं। आपातकालीन सूचनाएँ निर्धारित कर्मचारियों के लिए हैं। बुकिंग की रसीद से संदेश पढ़े जाने की पुष्टि नहीं होती।"]],
    [["Phone numbers and consent", "फ़ोन नंबर और सहमति"],
     ["We use the number you provide to follow up on your request. Appointment and lab forms ask for contact consent. The emergency form explains that submitting it allows staff to contact you. To change your number or ask staff to stop WhatsApp follow-ups, contact the hospital and identify the request.",
      "आपके अनुरोध पर संपर्क करने के लिए आपके दिए गए नंबर का उपयोग होता है। अपॉइंटमेंट और लैब फ़ॉर्म में संपर्क की सहमति माँगी जाती है। आपातकालीन फ़ॉर्म जमा करके आप कर्मचारियों को संपर्क करने की अनुमति देते हैं। नंबर बदलने या WhatsApp पर संदेश रोकने के लिए अस्पताल को अपने अनुरोध की जानकारी दें।"]],
    [["Meta WhatsApp Cloud API", "Meta WhatsApp Cloud API"],
     ["For Cloud API messages, Meta processes the recipient number and message or template. The hospital can receive incoming messages and delivery updates. Its webhook records a hashed message identifier, event type and time without saving the incoming text or sender number in the event log. The outgoing alert history can include a provider message ID, contact reference, delivery state and error code.",
      "Cloud API से भेजे गए संदेशों के लिए Meta प्राप्तकर्ता का नंबर और संदेश या टेम्पलेट संसाधित करता है। अस्पताल को आने वाले संदेश और डिलीवरी की स्थिति मिल सकती है। वेबहुक के इवेंट रिकॉर्ड में संदेश पहचान संख्या का हैश, घटना का प्रकार और समय दर्ज होता है। इसमें आने वाले संदेश का पाठ और भेजने वाले का नंबर सहेजा नहीं जाता। भेजी गई सूचना के रिकॉर्ड में प्रदाता की संदेश आईडी, संपर्क का संदर्भ, डिलीवरी की स्थिति और त्रुटि कोड हो सकते हैं।"]],
    [["Supabase data storage", "Supabase में डेटा का भंडारण"],
     ["The website uses Supabase to store records such as booking and lab requests, contact details, consent, staff activity and notification history. Authorized staff use these records to manage requests.",
      "वेबसाइट बुकिंग और लैब अनुरोध, संपर्क विवरण, सहमति, कर्मचारियों की कार्रवाई और सूचनाओं के रिकॉर्ड रखने के लिए Supabase का उपयोग करती है। अधिकृत कर्मचारी इनसे अनुरोधों का प्रबंधन करते हैं।"]],
    [["Data security", "डेटा की सुरक्षा"],
     ["Staff sign-in and permission checks limit access to request records. The webhook checks Meta’s signature before processing events. Keep reference numbers private and avoid sending passwords, one-time codes or unrelated medical documents.",
      "कर्मचारियों के लॉगिन और अनुमति की जाँच से अनुरोध के रिकॉर्ड तक पहुँच सीमित रहती है। वेबहुक घटनाएँ दर्ज करने से पहले Meta के हस्ताक्षर की जाँच करता है। संदर्भ संख्या निजी रखें और पासवर्ड, ओटीपी या असंबंधित चिकित्सा दस्तावेज़ न भेजें।"]],
    [["Data retention", "डेटा कितने समय तक रहता है"],
     ["Request history and communication records can remain after a request is closed. For information about how long a particular record is kept or whether it can be removed, contact the hospital.",
      "अनुरोध बंद होने के बाद भी उसका इतिहास और बातचीत के रिकॉर्ड रह सकते हैं। किसी विशेष रिकॉर्ड को रखने की अवधि या उसे हटाने की संभावना के बारे में अस्पताल से पूछें।"]],
    [["Third-party service providers", "अन्य सेवा प्रदाता"],
     ["Hosting providers handle website traffic. Supabase provides database services and Meta provides WhatsApp messaging. Opening maps, videos or social links may share your network address and browser information with the relevant provider. Those services have their own privacy policies.",
      "होस्टिंग प्रदाता वेबसाइट का ट्रैफ़िक संभालते हैं। Supabase डेटाबेस सेवा और Meta WhatsApp संदेश सेवा देता है। नक्शे, वीडियो या सोशल लिंक खोलने पर संबंधित प्रदाता को आपका नेटवर्क पता और ब्राउज़र की जानकारी मिल सकती है। इन सेवाओं की अपनी गोपनीयता नीतियाँ हैं।"]],
    [["Your rights and deletion requests", "आपके अधिकार और डेटा हटाने के अनुरोध"],
     ["You can ask what information is held about you, request a correction, change your contact preferences or ask for deletion. The hospital may need to verify your identity and review which records can be changed or removed.",
      "आप पूछ सकते हैं कि आपकी कौन सी जानकारी रखी गई है। आप सुधार, संपर्क की पसंद बदलने या डेटा हटाने का अनुरोध कर सकते हैं। अस्पताल को आपकी पहचान और किन रिकॉर्ड में बदलाव या हटाना संभव है, इसकी जाँच करनी पड़ सकती है।"]],
    contact,
    [["Policy updates", "नीति में बदलाव"],
     ["The hospital may revise this page when website services or data practices change. Check this page for updates before submitting new information.",
      "वेबसाइट की सेवाओं या डेटा के उपयोग में बदलाव होने पर अस्पताल इस पन्ने को संशोधित कर सकता है। नई जानकारी भेजने से पहले यहाँ बदलाव देख लें।"]],
  ],
};
