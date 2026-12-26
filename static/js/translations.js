/**
 * SmartCrop AI — English & Hindi (EN | हिंदी) Localization Registry
 * Translates UI labels, 14 crop names, 38 foliar conditions, and plain-language care guidance.
 */

window.SMARTCROP_I18N = {
  ui: {
    en: {
      brandSub: "Plant Health Helper",
      engineOnline: "Ready to Scan",
      sidebarModules: "Menu",
      navDetector: "Disease Detector",
      navLibrary: "Crop Library",
      navOverview: "Project Overview & SDG 2",
      navDataset: "Dataset & EDA",
      navArchitecture: "Architecture & Models",
      navEvaluation: "Model Evaluation",
      navLive: "Live",
      sdgPill: "UN SDG 2 • ZERO HUNGER",
      sdgCopy: "Simple, fast crop leaf health checks to protect harvests.",
      mobileOnline: "Ready",

      detectorEyebrow: "Plant Health Check",
      detectorTitle: "Crop Disease Detector",
      detectorSubtitle: "Take a photo or upload a single leaf picture to instantly identify the plant, check for disease, and get simple cure and prevention steps.",

      intakeTitle: "Check Your Plant",
      intakeBadge: "Auto-Detect Ready",
      intakeBadgeSymptoms: "No Photo Needed",
      modeScanPhoto: "Scan Leaf Photo",
      modeCheckSymptoms: "No Photo? Check by Symptoms",
      symptomIntroTitle: "No camera or leaf photo? No problem!",
      symptomIntroSub: "Pick your crop below and tap the signs you notice on the leaves to find the problem and treatment steps.",
      symptomCropLabel: "1. Choose Your Crop",
      symptomCropHint: "Select from all 14 supported crops",
      symptomPickLabel: "2. What Do You See on the Leaves?",
      symptomPickHint: "Tap one or more matching signs",
      symptomSelectOne: "Please tap at least one symptom you see on the plant.",
      btnClearSymptoms: "Clear Selection",
      btnFindProblemCure: "Find Problem & Cure",
      noLeafHeading: "No Leaf Detected in Photo",
      noLeafCopy: "This image does not appear to show a clear plant leaf (for example, a selfie, wall, or object). Please upload a close-up photo of a single leaf in good daylight, or diagnose your plant without a photo.",
      btnCheckBySymptomsInstead: "Check by Symptoms Instead",
      btnTryAnotherPhoto: "Try Another Photo",
      cropLabel: "Select Crop (Optional)",
      cropHint: "Leave on Auto-Detect to automatically identify both plant and problem",
      cropAuto: "Auto-Detect Plant & Problem (Recommended)",
      dropzoneTitle: "Upload or Snap Leaf Photo",
      dropzoneSub: "Drag & drop a leaf photo here, upload from gallery, or use your phone camera",
      dropzoneFormats: "JPG • PNG • WEBP",
      btnBrowse: "Upload Leaf Photo",
      btnCamera: "Take Photo",
      pillAuto: "Auto-Detect",
      pillTomato: "Tomato",
      pillCorn: "Corn",
      pillPotato: "Potato",
      pillApple: "Apple",
      pillGrape: "Grape",
      pillPepper: "Bell Pepper",
      btnFieldContrast: "Field Contrast",
      mnavDetector: "Detector",
      mnavOverview: "Overview",
      mnavDataset: "Dataset",
      mnavModels: "Models",
      mnavEvaluation: "Evaluation",
      actionPlanBadge: "Field Action Plan",
      btnPrintShort: "Print Report",
      btnShareSummary: "Share Summary",
      btnShareCopied: "Copied!",
      rtabCure: "Cure & Spray Plan",
      rtabDamage: "Damage & AI X-Ray",
      rtabWeather: "Weather & Prevention",
      secSafeCare: "Safe Care & Spraying Steps",
      safeCareHealthyText: "1. Water steadily at the soil/root zone in the morning so leaves dry quickly.\n2. Keep garden tools clean and remove dry fallen leaves around the plant base.\n3. No chemical spray is needed—inspect upper and lower leaf surfaces once a week.",
      safeCareDiseaseText: "1. Remove heavily damaged leaves into a sealed bag—do not compost infected foliage.\n2. Disinfect shears or hands with soap or rubbing alcohol before touching healthy plants.\n3. Apply sprays early in the morning or late evening on calm days to protect pollinators, and follow label dosage.",
      xrayDragHint: "Drag slider to peel X-Ray",
      xrayTagOriginal: "Original",
      xrayTagXray: "AI X-Ray",
      btnOriginal100: "100% Original",
      btnSplit50: "50 / 50 Split",
      btnXray100: "100% X-Ray",
      btnInstallApp: "Install App",
      mnavLibrary: "Library",
      modeFieldScout: "Field Scout (Multi-Leaf)",
      intakeBadgeScout: "Batch 2–6 Leaves",
      scoutIntroTitle: "Scout an Entire Plot at Once (2–6 Leaves)",
      scoutIntroSub: "Upload 2 to 6 leaf photos from different plants in your plot to get a quick field health summary and spot-treatment plan.",
      scoutDropTitle: "Select 2–6 Leaf Photos",
      scoutDropSub: "Drag & drop multiple photos or click below to pick leaves from your field",
      btnScoutBrowse: "Choose 2–6 Photos",
      scoutValidationErr: "Please select between 2 and 6 leaf photos to run Field Scout mode.",
      btnRunScout: "Scout All Leaves",
      scoutSummaryTag: "Field Scout Summary",
      timelineHeading: "Day 1 → Week 2 Recovery Timeline",
      tDay1Badge: "Day 1",
      tDay1Title: "Immediate Action",
      tDay1DescDisease: "Prune heavily spotted leaves into a sealed bag and isolate affected plants to halt spore spread.",
      tDay1DescHealthy: "Keep consistent morning watering at the root zone and remove any dry debris around the plant base.",
      tDay2Badge: "Day 2–3",
      tDay2Title: "Targeted Treatment",
      tDay2DescDisease: "Apply the recommended organic or fungicide/bactericide spray early morning on calm dry foliage.",
      tDay2DescHealthy: "No treatment spray required—maintain balanced compost or crop nutrition for strong immunity.",
      tDay7Badge: "Day 7",
      tDay7Title: "Follow-Up Check",
      tDay7DescDisease: "Re-scan a fresh upper leaf to confirm spread has stopped; repeat protective spray on Day 10–14 only if new spots appear.",
      tDay7DescHealthy: "Do a quick weekly scan of upper and lower leaf surfaces to keep your plot healthy.",
      sprayCalcTitle: "Spray Mix Calculator",
      sprayCalcSub: "Adjust tank size or field area",
      sprayUnitLiters: "Liters (Knapsack Pump)",
      sprayUnitAcres: "Acres",
      sprayUnitBigha: "Bigha",
      sprayCalcDisclaimer: "Always verify exact concentration on your product label before mixing.",
      healthyRefHeading: "Healthy Reference Leaf Comparison",
      healthyRefBadge: "Healthy Reference",
      healthyRefExactBadge: "Exact Crop Healthy Leaf",
      healthyRefGuideBadge: "Healthy Texture Reference",
      healthyRefScanned: "Your Scanned Leaf",
      healthyRefTarget: "Healthy Reference Leaf",
      farmLogTitle: "My Farm Log",
      farmLogSub: "Saved plant checks on this device with plot tags & CSV export",
      btnExportCsv: "Export CSV",
      farmPlotLabel: "Active Plot Tag:",
      farmPlotPlaceholder: "e.g., North Plot, Polyhouse 1, Field B",
      farmLogEmpty: "No scans logged yet. Run a leaf scan, Field Scout, or Symptom Check to build your offline Farm Log.",
      farmLogHealthyWord: "Healthy",
      farmLogInfectedWord: "Infected",
      libraryEyebrow: "Offline Agronomy Handbook",
      libraryTitle: "Crop & Disease Library",
      librarySubtitle: "Search all 14 supported crops and 38 plant conditions anytime—even offline—to read visual symptoms, immediate cures, and prevention steps without uploading a photo.",
      librarySpecCrops: "Crops",
      librarySpecConditions: "Conditions",
      librarySearchPlaceholder: "Search crop, disease, or symptom (e.g., Blight, Rust, Tomato)...",
      libraryAllCrops: "All 14 Crops",
      libFilterAll: "All",
      libFilterFungal: "Fungal",
      libFilterBacterial: "Bacterial",
      libFilterViral: "Viral & Pest",
      libFilterHealthy: "Healthy",
      sampleStripTitle: "Try Sample Leaf",
      sampleStripNote: "Tap any leaf to test",
      stageTag: "PHOTO READY",
      btnClear: "Clear Photo",
      btnAnalyze: "Check Plant Health",
      btnAnalyzing: "Checking Leaf...",

      resultHeaderTitle: "Diagnosis Result",
      btnListen: "Listen / सुनें",
      btnStopListen: "Stop",
      btnPrint: "Save / Print Report",
      emptyHeading: "Ready to Check Your Plant",
      emptyCopy: "Take a photo, upload a leaf picture, or tap one of the sample leaves on the left to see the plant, problem, and simple care steps.",
      step1: "Add a clear leaf photo",
      step2: "Auto-detect plant & problem",
      step3: "Get cure & prevention steps",
      loadingHeading: "Checking Your Leaf Photo...",
      loadingCopy: "Identifying the plant and checking for signs of disease or pest damage.",

      labelPlant: "Plant Identified",
      labelProblem: "Problem / Condition",
      statusHealthy: "Healthy Plant",
      statusDiseased: "Disease Detected",

      severityHeading: "Leaf Damage Severity",
      stageTickHealthy: "Healthy",
      stageTickEarly: "Early Stage",
      stageTickModerate: "Moderate",
      stageTickSevere: "Severe",
      mascotHealthy: "Healthy & Happy!",
      mascotNeedsCare: "Needs Care!",

      weatherHeading: "Local Weather Spread Risk",
      weatherPlaceholder: "Enter city or town (e.g., Greater Noida, Delhi, Bhopal)",
      btnCheckRisk: "Check Risk",
      btnUseLocation: "Use My Location",
      weatherPrompt: "Enter your city/village or tap \"Use My Location\" to check if today's live weather speeds up disease spread.",
      weatherLoading: "Fetching live local weather...",
      weatherLocating: "Getting your GPS location...",
      weatherEnterCityErr: "Please enter a city or town name first.",
      weatherNotFoundErr: "Could not find that city or town. Try a nearby major town name.",
      weatherFetchErr: "Could not load live weather right now. Please check your internet connection and retry.",
      weatherGeoUnsupported: "Location services are not supported in this browser. Please enter your city name.",
      weatherGeoDenied: "Location access was blocked. Please type your city or town name instead.",
      weatherYourLocation: "Your Current Location",
      weatherLiveTag: "Live Weather",
      weatherTempLabel: "Temperature",
      weatherHumidityLabel: "Humidity",
      weatherRainLabel: "Rain Chance",
      weatherRiskHigh: "High Spread Risk",
      weatherRiskModerate: "Moderate Spread Risk",
      weatherRiskLow: "Low Spread Risk",

      xrayHeading: "Leaf Visual Inspection",
      btnOriginalLeaf: "Original Leaf",
      btnShowXray: "Show Infected Regions (AI X-Ray)",
      xrayCaptionOriginal: "Showing uploaded leaf photo",
      xrayCaptionOverlay: "Highlighted hotspots show where AI detected infection signs",
      xrayLegendLow: "Normal Leaf",
      xrayLegendHigh: "Infected Hotspot",

      secSymptoms: "What to Look For (Symptoms)",
      secCure: "Immediate Cure & Treatment",
      secPrevention: "Prevention Tips",
      printDateLabel: "Report Date",

      recentTitle: "Recent Scans",
      recentSub: "Last 5 checked plants saved on this device",
      recentSavedSuffix: "saved",
      recentClear: "Clear",
      recentEmpty: "No recent scans yet. Take a photo, upload a leaf, or tap a sample leaf above to save your last 5 checks.",
      recentView: "View",

      tipsHeading: "Tips for Best Photo Results",
      tipsBadge: "Simple Guide",
      tip1Title: "1. One Leaf Close-Up",
      tip1Body: "Hold or place one symptomatic leaf flat against a plain surface so the leaf fills most of the photo.",
      tip2Title: "2. Good Natural Light",
      tip2Body: "Take photos in bright daylight without harsh shadows or blur for the clearest plant check.",
      tip3Title: "3. Auto-Detect Works First",
      tip3Body: "Leave the crop menu on Auto-Detect. Only choose a crop manually if you want to narrow down the check.",
      tip4Title: "4. Safe Spraying",
      tip4Body: "Always confirm severe outbreaks with your local agriculture advisor before applying strong chemical sprays.",

      footerLeft: "SmartCrop AI — Farmer-Friendly Plant Health Assistant",
      footerRight: "Supports 14 Crops • 38 Plant Conditions"
    },
    hi: {
      brandSub: "फसल स्वास्थ्य सहायक",
      engineOnline: "जाँच के लिए तैयार",
      sidebarModules: "मेनू",
      navDetector: "रोग पहचान (Detector)",
      navLibrary: "फसल पुस्तकालय",
      navOverview: "परियोजना और SDG 2",
      navDataset: "डेटासेट और विश्लेषण",
      navArchitecture: "मॉडल संरचना",
      navEvaluation: "मॉडल मूल्यांकन",
      navLive: "लाइव",
      sdgPill: "UN SDG 2 • शून्य भुखमरी",
      sdgCopy: "फसल बचाने के लिए पत्ती की त्वरित और आसान स्वास्थ्य जाँच।",
      mobileOnline: "तैयार",

      detectorEyebrow: "फसल स्वास्थ्य जाँच",
      detectorTitle: "फसल रोग पहचानकर्ता",
      detectorSubtitle: "पौधे और रोग की तुरंत पहचान करने तथा आसान इलाज व बचाव के उपाय जानने के लिए एक पत्ती की फ़ोटो लें या अपलोड करें।",

      intakeTitle: "अपने पौधे की जाँच करें",
      intakeBadge: "स्वतः पहचान चालू",
      intakeBadgeSymptoms: "फ़ोटो की ज़रूरत नहीं",
      modeScanPhoto: "पत्ती की फ़ोटो स्कैन करें",
      modeCheckSymptoms: "फ़ोटो नहीं है? लक्षण से जाँचें",
      symptomIntroTitle: "कैमरा या पत्ती की फ़ोटो नहीं है? कोई बात नहीं!",
      symptomIntroSub: "नीचे अपनी फसल चुनें और पत्तियों पर दिखने वाले लक्षणों पर टैप करें ताकि रोग और इलाज पता चल सके।",
      symptomCropLabel: "1. अपनी फसल चुनें",
      symptomCropHint: "सभी 14 समर्थित फसलों में से चुनें",
      symptomPickLabel: "2. पत्तियों पर क्या लक्षण दिख रहे हैं?",
      symptomPickHint: "एक या अधिक मिलते-जुलते लक्षण चुनें",
      symptomSelectOne: "कृपया पौधे पर दिखने वाला कम से कम एक लक्षण चुनें।",
      btnClearSymptoms: "चुनाव साफ़ करें",
      btnFindProblemCure: "रोग और इलाज खोजें",
      noLeafHeading: "फ़ोटो में कोई पत्ती नहीं मिली",
      noLeafCopy: "इस फ़ोटो में कोई साफ़ पौधे की पत्ती दिखाई नहीं दे रही है (जैसे सेल्फी, दीवार या अन्य वस्तु)। कृपया दिन की रोशनी में एक पत्ती की नज़दीकी फ़ोटो अपलोड करें, या बिना फ़ोटो के लक्षणों से जाँच करें।",
      btnCheckBySymptomsInstead: "लक्षणों से जाँच करें",
      btnTryAnotherPhoto: "दूसरी फ़ोटो चुनें",
      cropLabel: "फसल चुनें (वैकल्पिक)",
      cropHint: "पौधा और रोग अपने आप पहचानने के लिए इसे 'स्वतः पहचान' पर रहने दें",
      cropAuto: "पौधा और रोग स्वतः पहचानें (अनुशंसित)",
      dropzoneTitle: "पत्ती की फ़ोटो अपलोड या कैप्चर करें",
      dropzoneSub: "पत्ती की फ़ोटो यहाँ खींचकर छोड़ें, गैलरी से चुनें, या मोबाइल कैमरे से फ़ोटो लें",
      dropzoneFormats: "JPG • PNG • WEBP",
      btnBrowse: "पत्ती की फ़ोटो अपलोड करें",
      btnCamera: "फ़ोटो लें (कैमरा)",
      pillAuto: "स्वतः पहचान",
      pillTomato: "टमाटर",
      pillCorn: "मक्का",
      pillPotato: "आलू",
      pillApple: "सेब",
      pillGrape: "अंगूर",
      pillPepper: "शिमला मिर्च",
      btnFieldContrast: "धूप मोड",
      mnavDetector: "जाँच",
      mnavOverview: "परिचय",
      mnavDataset: "डेटासेट",
      mnavModels: "मॉडल",
      mnavEvaluation: "मूल्यांकन",
      actionPlanBadge: "खेत कार्य योजना",
      btnPrintShort: "प्रिंट रिपोर्ट",
      btnShareSummary: "सारांश शेयर करें",
      btnShareCopied: "कॉपी किया गया!",
      rtabCure: "इलाज व छिड़काव",
      rtabDamage: "नुकसान व AI X-Ray",
      rtabWeather: "मौसम व बचाव",
      secSafeCare: "सुरक्षित देखभाल और छिड़काव नियम",
      safeCareHealthyText: "1. सुबह के समय सीधे जड़ों के पास सिंचाई करें ताकि पत्तियाँ सूखी रहें।\n2. औज़ार साफ़ रखें और पौधे के नीचे गिरी सूखी पत्तियाँ हटा दें।\n3. किसी रासायनिक छिड़काव की आवश्यकता नहीं है—सप्ताह में एक बार पत्तियों की जाँच करें।",
      safeCareDiseaseText: "1. अधिक संक्रमित पत्तियों को तोड़कर खेत से दूर नष्ट करें—इन्हें खाद में न डालें।\n2. स्वस्थ पौधों को छूने से पहले हाथ और कैंची/औज़ार साबुन या सैनिटाइज़र से साफ़ करें।\n3. छिड़काव हमेशा सुबह जल्दी या शाम को शांत हवा में करें और दवा की सही मात्रा का पालन करें।",
      xrayDragHint: "X-Ray देखने के लिए स्लाइडर खींचें",
      xrayTagOriginal: "मूल पत्ती",
      xrayTagXray: "AI X-Ray",
      btnOriginal100: "100% मूल पत्ती",
      btnSplit50: "50 / 50 तुलना",
      btnXray100: "100% AI X-Ray",
      btnInstallApp: "ऐप इंस्टॉल करें",
      mnavLibrary: "पुस्तकालय",
      modeFieldScout: "फील्ड स्काउट (2–6 पत्तियाँ)",
      intakeBadgeScout: "बैच 2–6 पत्तियाँ",
      scoutIntroTitle: "एक साथ पूरे खेत की जाँच करें (2–6 पत्तियाँ)",
      scoutIntroSub: "खेत के अलग-अलग पौधों से 2 से 6 पत्ती की फ़ोटो अपलोड करें और तुरंत पूरे खेत का स्वास्थ्य सारांश पाएँ।",
      scoutDropTitle: "2–6 पत्ती की फ़ोटो चुनें",
      scoutDropSub: "एक साथ कई फ़ोटो खींचकर छोड़ें या नीचे क्लिक करके चुनें",
      btnScoutBrowse: "2–6 फ़ोटो चुनें",
      scoutValidationErr: "फील्ड स्काउट मोड के लिए कृपया 2 से 6 पत्ती की फ़ोटो चुनें।",
      btnRunScout: "सभी पत्तियाँ जाँचें",
      scoutSummaryTag: "फील्ड स्काउट सारांश",
      timelineHeading: "दिन 1 → सप्ताह 2 उपचार योजना",
      tDay1Badge: "दिन 1",
      tDay1Title: "तुरंत कदम",
      tDay1DescDisease: "अधिक संक्रमित पत्तियों को तोड़कर सील थैली में खेत से दूर नष्ट करें और बीमार पौधों को अलग रखें।",
      tDay1DescHealthy: "सुबह के समय जड़ों के पास नियमित सिंचाई करें और पौधे के नीचे से सूखी पत्तियाँ साफ़ रखें।",
      tDay2Badge: "दिन 2–3",
      tDay2Title: "लक्षित छिड़काव / उपचार",
      tDay2DescDisease: "सुबह शांत मौसम में सूखी पत्तियों पर अनुशंसित जैविक या फफूंद/जीवाणु रोधी छिड़काव करें।",
      tDay2DescHealthy: "किसी छिड़काव की ज़रूरत नहीं है—पौधे की मजबूती के लिए संतुलित खाद और पोषण बनाए रखें।",
      tDay7Badge: "दिन 7",
      tDay7Title: "पुनः जाँच (Follow-Up)",
      tDay7DescDisease: "नई ऊपरी पत्ती की फिर से जाँच करें कि रोग रुक गया है; नए धब्बे दिखने पर ही दिन 10–14 पर छिड़काव दोहराएँ।",
      tDay7DescHealthy: "फसल को स्वस्थ बनाए रखने के लिए हर सप्ताह पत्तियों के ऊपर और नीचे की जाँच करते रहें।",
      sprayCalcTitle: "स्प्रे घोल कैलकुलेटर",
      sprayCalcSub: "टंकी (लीटर) या खेत का क्षेत्रफल चुनें",
      sprayUnitLiters: "लीटर (नैपसैक पंप)",
      sprayUnitAcres: "एकड़ (Acres)",
      sprayUnitBigha: "बीघा (Bigha)",
      sprayCalcDisclaimer: "घोल बनाने से पहले हमेशा दवा के पैकेट पर लिखी सही मात्रा अवश्य जाँचें।",
      healthyRefHeading: "स्वस्थ पत्ती से तुलना (Reference)",
      healthyRefBadge: "स्वस्थ संदर्भ",
      healthyRefExactBadge: "इसी फसल की स्वस्थ पत्ती",
      healthyRefGuideBadge: "स्वस्थ पत्ती बनावट गाइड",
      healthyRefScanned: "आपकी जाँची गई पत्ती",
      healthyRefTarget: "स्वस्थ संदर्भ पत्ती",
      farmLogTitle: "मेरा खेत रिकॉर्ड (My Farm Log)",
      farmLogSub: "प्लॉट टैग और CSV डाउनलोड के साथ इस डिवाइस पर सहेजी गई जाँचें",
      btnExportCsv: "CSV डाउनलोड",
      farmPlotLabel: "सक्रिय प्लॉट टैग:",
      farmPlotPlaceholder: "जैसे: उत्तरी खेत, पॉलीहाउस 1, प्लॉट B",
      farmLogEmpty: "अभी कोई जाँच दर्ज नहीं है। अपना ऑफ़लाइन खेत रिकॉर्ड बनाने के लिए पत्ती जाँच या लक्षण जाँच करें।",
      farmLogHealthyWord: "स्वस्थ",
      farmLogInfectedWord: "संक्रमित",
      libraryEyebrow: "ऑफ़लाइन कृषि पुस्तिका",
      libraryTitle: "फसल एवं रोग पुस्तकालय",
      librarySubtitle: "बिना फ़ोटो अपलोड किए और ऑफ़लाइन भी सभी 14 फसलों व 38 स्थितियों के लक्षण, इलाज और बचाव के उपाय खोजें।",
      librarySpecCrops: "फसलें",
      librarySpecConditions: "स्थितियाँ",
      librarySearchPlaceholder: "फसल, रोग या लक्षण खोजें (जैसे टमाटर, झुलसा, रतुआ)...",
      libraryAllCrops: "सभी 14 फसलें",
      libFilterAll: "सभी",
      libFilterFungal: "फफूंद (Fungal)",
      libFilterBacterial: "जीवाणु (Bacterial)",
      libFilterViral: "वायरस व कीट",
      libFilterHealthy: "स्वस्थ",
      sampleStripTitle: "नमूना पत्ती आज़माएँ",
      sampleStripNote: "तुरंत जाँच के लिए टैप करें",
      stageTag: "फ़ोटो तैयार है",
      btnClear: "फ़ोटो हटाएँ",
      btnAnalyze: "पौधे की जाँच करें",
      btnAnalyzing: "जाँच हो रही है...",

      resultHeaderTitle: "जाँच परिणाम (Diagnosis Result)",
      btnListen: "सुनें",
      btnStopListen: "रोकें",
      btnPrint: "रिपोर्ट सेव / प्रिंट करें",
      emptyHeading: "पौधे की जाँच के लिए तैयार",
      emptyCopy: "पौधे, रोग और आसान उपचार जानने के लिए कैमरे से फ़ोटो लें, पत्ती की फ़ोटो अपलोड करें, या बाईं ओर दी गई नमूना पत्ती पर टैप करें।",
      step1: "साफ़ पत्ती की फ़ोटो जोड़ें",
      step2: "पौधा व रोग स्वतः पहचानें",
      step3: "इलाज और बचाव के उपाय पाएँ",
      loadingHeading: "आपकी पत्ती की जाँच हो रही है...",
      loadingCopy: "पौधे की पहचान और रोग या कीट के लक्षणों की जाँच की जा रही है।",

      labelPlant: "पहचाना गया पौधा",
      labelProblem: "समस्या / रोग",
      statusHealthy: "स्वस्थ पौधा",
      statusDiseased: "रोग पाया गया",

      severityHeading: "पत्ती नुकसान का स्तर",
      stageTickHealthy: "स्वस्थ",
      stageTickEarly: "शुरुआती चरण",
      stageTickModerate: "मध्यम",
      stageTickSevere: "गंभीर",
      mascotHealthy: "स्वस्थ और खुश!",
      mascotNeedsCare: "देखभाल की ज़रूरत!",

      weatherHeading: "स्थानीय मौसम रोग फैलाव जोखिम",
      weatherPlaceholder: "शहर या कस्बा लिखें (जैसे ग्रेटर नोएडा, दिल्ली, भोपाल)",
      btnCheckRisk: "जोखिम जाँचें",
      btnUseLocation: "मेरी लोकेशन चुनें",
      weatherPrompt: "आज का मौसम रोग फैला सकता है या नहीं, यह जानने के लिए अपना शहर/गाँव लिखें या \"मेरी लोकेशन चुनें\" दबाएँ।",
      weatherLoading: "ताज़ा स्थानीय मौसम जानकारी ली जा रही है...",
      weatherLocating: "आपकी GPS लोकेशन खोजी जा रही है...",
      weatherEnterCityErr: "कृपया पहले किसी शहर या कस्बे का नाम लिखें।",
      weatherNotFoundErr: "यह शहर या कस्बा नहीं मिला। कृपया किसी नज़दीकी बड़े शहर का नाम आज़माएँ।",
      weatherFetchErr: "अभी मौसम की जानकारी नहीं मिल सकी। कृपया इंटरनेट जाँचें और दोबारा प्रयास करें।",
      weatherGeoUnsupported: "इस ब्राउज़र में लोकेशन सेवा उपलब्ध नहीं है। कृपया अपने शहर का नाम लिखें।",
      weatherGeoDenied: "लोकेशन की अनुमति नहीं मिली। कृपया अपने शहर या कस्बे का नाम लिखें।",
      weatherYourLocation: "आपकी वर्तमान लोकेशन",
      weatherLiveTag: "ताज़ा मौसम",
      weatherTempLabel: "तापमान",
      weatherHumidityLabel: "नमी (Humidity)",
      weatherRainLabel: "बारिश की संभावना",
      weatherRiskHigh: "उच्च फैलाव जोखिम",
      weatherRiskModerate: "मध्यम फैलाव जोखिम",
      weatherRiskLow: "कम फैलाव जोखिम",

      xrayHeading: "पत्ती का दृश्य निरीक्षण",
      btnOriginalLeaf: "मूल पत्ती",
      btnShowXray: "संक्रमित हिस्से देखें (AI X-Ray)",
      xrayCaptionOriginal: "अपलोड की गई मूल पत्ती की फ़ोटो",
      xrayCaptionOverlay: "रंगीन हिस्से दिखाते हैं कि AI ने रोग के लक्षण कहाँ पहचाने",
      xrayLegendLow: "सामान्य भाग",
      xrayLegendHigh: "संक्रमित केंद्र",

      secSymptoms: "लक्षण क्या देखें (Symptoms)",
      secCure: "तुरंत इलाज और उपचार",
      secPrevention: "बचाव के उपाय (Prevention)",
      printDateLabel: "रिपोर्ट तिथि",

      recentTitle: "हाल की जाँचें (Recent Scans)",
      recentSub: "इस डिवाइस पर सहेजी गई पिछली 5 जाँचें",
      recentSavedSuffix: "सहेजी गईं",
      recentClear: "साफ़ करें",
      recentEmpty: "अभी कोई पिछली जाँच नहीं है। फ़ोटो लें, अपलोड करें, या ऊपर किसी नमूना पत्ती पर टैप करें।",
      recentView: "देखें",

      tipsHeading: "बेहतर फ़ोटो के लिए सुझाव",
      tipsBadge: "आसान गाइड",
      tip1Title: "1. एक पत्ती की नज़दीकी फ़ोटो",
      tip1Body: "एक ही प्रभावित पत्ती को सादी सतह पर रखकर नज़दीक से फ़ोटो लें ताकि पत्ती साफ़ दिखे।",
      tip2Title: "2. अच्छी प्राकृतिक रोशनी",
      tip2Body: "तेज़ परछाई या धुंध से बचने के लिए दिन की साफ़ रोशनी में फ़ोटो लें।",
      tip3Title: "3. स्वतः पहचान सबसे आसान",
      tip3Body: "फसल विकल्प को 'स्वतः पहचान' पर ही रहने दें। केवल विशेष जाँच के लिए फसल चुनें।",
      tip4Title: "4. सुरक्षित दवा उपयोग",
      tip4Body: "गंभीर प्रकोप होने पर तेज़ रासायनिक दवा छिड़कने से पहले स्थानीय कृषि सलाहकार से सलाह लें।",

      footerLeft: "SmartCrop AI — किसान-अनुकूल फसल स्वास्थ्य सहायक",
      footerRight: "14 फसलें • 38 पौध स्थितियाँ समर्थित"
    }
  },

  cropsHi: {
    "Apple": "सेब",
    "Bell Pepper": "शिमला मिर्च",
    "Blueberry": "ब्लूबेरी",
    "Cherry": "चेरी",
    "Cherry (including sour)": "चेरी",
    "Corn (Maize)": "मक्का",
    "Grape": "अंगूर",
    "Orange": "संतरा (नींबू वर्गीय)",
    "Orange (Citrus)": "संतरा (नींबू वर्गीय)",
    "Peach": "आड़ू",
    "Potato": "आलू",
    "Raspberry": "रास्पबेरी",
    "Soybean": "सोयाबीन",
    "Squash": "कद्दू / स्क्वैश",
    "Strawberry": "स्ट्रॉबेरी",
    "Tomato": "टमाटर",
    "Unconfirmed / Uncertain": "अनिश्चित",
    "Unrecognized Plant Species": "अज्ञात पौधा",
    "Unknown": "अज्ञात"
  },

  samplesHi: {
    "Apple Scab": "सेब का स्कैब रोग",
    "Tomato Early Blight": "टमाटर अगेती झुलसा",
    "Corn Common Rust": "मक्का सामान्य रतुआ",
    "Healthy Bell Pepper": "स्वस्थ शिमला मिर्च",
    "Grape Black Rot": "अंगूर काला सड़न",
    "Potato Late Blight": "आलू पछेती झुलसा"
  },

  rawClassHi: {
    "Apple___Apple_scab": "सेब का स्कैब (पपड़ी रोग)",
    "Apple___Black_rot": "काला सड़न रोग (ब्लैक रॉट)",
    "Apple___Cedar_apple_rust": "सीडर-एप्पल रतुआ (रस्ट)",
    "Apple___healthy": "स्वस्थ सेब का पौधा",
    "Blueberry___healthy": "स्वस्थ ब्लूबेरी का पौधा",
    "Cherry_(including_sour)___Powdery_mildew": "चूर्णिल आसिता (पाउडरी मिल्ड्यू)",
    "Cherry_(including_sour)___healthy": "स्वस्थ चेरी का पौधा",
    "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": "भूरा पत्ती धब्बा रोग (ग्रे लीफ स्पॉट)",
    "Corn_(maize)___Common_rust_": "सामान्य रतुआ रोग (कॉमन रस्ट)",
    "Corn_(maize)___Northern_Leaf_Blight": "उत्तरी पत्ती झुलसा रोग",
    "Corn_(maize)___healthy": "स्वस्थ मक्का का पौधा",
    "Grape___Black_rot": "अंगूर का काला सड़न रोग (ब्लैक रॉट)",
    "Grape___Esca_(Black_Measles)": "एस्का / काला खसरा रोग",
    "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": "पत्ती झुलसा रोग (लीफ ब्लाइट)",
    "Grape___healthy": "स्वस्थ अंगूर की बेल",
    "Orange___Haunglongbing_(Citrus_greening)": "सिट्रस ग्रीनिंग (हुआंगलोंगबिंग)",
    "Peach___Bacterial_spot": "जीवाणु धब्बा रोग (बैक्टीरियल स्पॉट)",
    "Peach___healthy": "स्वस्थ आड़ू का पौधा",
    "Pepper,_bell___Bacterial_spot": "जीवाणु धब्बा रोग (बैक्टीरियल स्पॉट)",
    "Pepper,_bell___healthy": "स्वस्थ शिमला मिर्च का पौधा",
    "Potato___Early_blight": "अगेती झुलसा रोग (अर्ली ब्लाइट)",
    "Potato___Late_blight": "पछेती झुलसा रोग (लेट ब्लाइट)",
    "Potato___healthy": "स्वस्थ आलू का पौधा",
    "Raspberry___healthy": "स्वस्थ रास्पबेरी का पौधा",
    "Soybean___healthy": "स्वस्थ सोयाबीन का पौधा",
    "Squash___Powdery_mildew": "चूर्णिल आसिता (पाउडरी मिल्ड्यू)",
    "Strawberry___Leaf_scorch": "पत्ती झुलसन रोग (लीफ स्कॉर्च)",
    "Strawberry___healthy": "स्वस्थ स्ट्रॉबेरी का पौधा",
    "Tomato___Bacterial_spot": "जीवाणु धब्बा रोग (बैक्टीरियल स्पॉट)",
    "Tomato___Early_blight": "अगेती झुलसा रोग (अर्ली ब्लाइट)",
    "Tomato___Late_blight": "पछेती झुलसा रोग (लेट ब्लाइट)",
    "Tomato___Leaf_Mold": "पत्ती फफूंद रोग (लीफ मोल्ड)",
    "Tomato___Septoria_leaf_spot": "सेप्टोरिया पत्ती धब्बा रोग",
    "Tomato___Spider_mites Two-spotted_spider_mite": "दो-धब्बेदार लाल मकड़ी कीट प्रकोप",
    "Tomato___Target_Spot": "टारगेट स्पॉट (लक्ष्य धब्बा रोग)",
    "Tomato___Tomato_Yellow_Leaf_Curl_Virus": "टमाटर पत्ती मरोड़ वायरस (लीफ कर्ल)",
    "Tomato___Tomato_mosaic_virus": "टमाटर मोज़ेक वायरस",
    "Tomato___healthy": "स्वस्थ टमाटर का पौधा",
    "Squash___healthy": "स्वस्थ कद्दू / स्क्वैश का पौधा",
    "Orange___healthy": "स्वस्थ संतरा (नींबू वर्गीय) का पौधा",
    "Soybean___general_stress": "प्रारंभिक पत्ती तनाव / धब्बे",
    "Blueberry___general_stress": "प्रारंभिक पत्ती तनाव / पीलापन",
    "Raspberry___general_stress": "प्रारंभिक पत्ती तनाव / धब्बे"
  },

  symptomCatalog: {
    "Tomato": [
      { id: "dark_target_rings", en: "Dark brown spots with concentric target rings on lower leaves", hi: "निचली पत्तियों पर गोल छल्लों वाले गहरे भूरे धब्बे (टारगेट रिंग्स)" },
      { id: "water_soaked_greasy", en: "Large water-soaked dark greasy patches with white underside fuzz", hi: "पानी से भीगे गहरे भूरे-काले धब्बे और पत्ती के नीचे सफेद फफूंद" },
      { id: "small_gray_black_dots", en: "Many tiny circular spots with gray-white centers & black dots", hi: "भूरे-सफेद केंद्र और काले बिंदुओं वाले अनेक छोटे गोल धब्बे" },
      { id: "bacterial_halo_spots", en: "Small water-soaked dark spots with yellow halos; leaves drop", hi: "पीले घेरे वाले छोटे गहरे धब्बे और पत्तियों का झड़ना" },
      { id: "velvety_olive_mold", en: "Yellow upper leaf spots with olive-green velvety mold underneath", hi: "ऊपर पीले धब्बे और पत्ती के नीचे जैतूनी मखमली फफूंद" },
      { id: "fine_stippling_webbing", en: "Fine yellow speckling/bronzing with tiny webbing under leaves", hi: "बारीक पीले बिंदु और पत्ती के नीचे महीन जाले या लाल माइट्स" },
      { id: "upward_yellow_curl", en: "Upward leaf curling & cupping with yellow margins (stunted growth)", hi: "पत्तियों का ऊपर की ओर मुड़ना, पीले किनारे और पौधे की बढ़वार रुकना" },
      { id: "mottled_mosaic_narrow", en: "Mottled light/dark green mosaic pattern or narrow twisted leaves", hi: "हल्के-गहरे हरे चितिदार (मोज़ेक) धब्बे या संकरी मुड़ी पत्तियाँ" },
      { id: "large_target_stem_fruit", en: "Larger brown target lesions spreading on leaves, stems & fruit", hi: "पत्तियों, तनों और फलों पर फैलते बड़े भूरे गोल धब्बे" },
      { id: "healthy_green", en: "Healthy vibrant green leaves with no spots, curling, or webbing", hi: "स्वस्थ गहरी हरी पत्तियाँ, कोई धब्बा या मुड़ाव नहीं", isHealthy: true }
    ],
    "Corn (Maize)": [
      { id: "rectangular_gray_veins", en: "Rectangular tan-to-gray lesions running parallel to leaf veins", hi: "पत्ती की नसों के समानांतर आयताकार भूरे-स्लेटी धब्बे" },
      { id: "rusty_brown_pustules", en: "Powdery cinnamon-brown or rusty red raised pustules on leaves", hi: "पत्तियों पर जंग जैसे भूरे या लाल उभरे हुए पाउडर वाले दाने" },
      { id: "long_cigar_lesions", en: "Long cigar-shaped grayish-green to tan blighted lesions", hi: "सिगार के आकार के लंबे भूरे-हरे झुलसे हुए धब्बे" },
      { id: "healthy_green", en: "Healthy long green leaves with no stripes, pustules, or spots", hi: "स्वस्थ लंबी हरी पत्तियाँ, कोई धब्बा या रतुआ नहीं", isHealthy: true }
    ],
    "Potato": [
      { id: "dark_target_rings", en: "Dark brown spots with concentric target rings on older lower leaves", hi: "पुरानी निचली पत्तियों पर गोल छल्लों वाले गहरे भूरे धब्बे" },
      { id: "water_soaked_white_fuzz", en: "Large water-soaked dark patches with white fuzzy underside growth", hi: "बड़े पानी-भीगे काले धब्बे और पत्ती के नीचे सफेद रुई जैसी फफूंद" },
      { id: "healthy_green", en: "Healthy dense dark green leaves and upright stems", hi: "स्वस्थ घनी गहरी हरी पत्तियाँ और मजबूत तने", isHealthy: true }
    ],
    "Apple": [
      { id: "velvety_olive_scab", en: "Olive-green to velvety brown-black spots with feathered margins", hi: "जैतूनी-हरे से मखमली काले धब्बे जिनके किनारे हल्के हों" },
      { id: "frogeye_purple_border", en: "Frog-eye leaf spots with purple borders and tan centers", hi: "बैंगनी किनारे और हल्के भूरे केंद्र वाले 'फ्रॉग-आई' धब्बे" },
      { id: "bright_orange_rust", en: "Bright yellow-orange or reddish spots with tiny black dots", hi: "चमकीले पीले-नारंगी या लाल धब्बे जिन पर छोटे काले बिंदु हों" },
      { id: "healthy_green", en: "Healthy uniform green leaves free of spots or rust", hi: "स्वस्थ समान हरी पत्तियाँ, कोई धब्बा या जंग नहीं", isHealthy: true }
    ],
    "Bell Pepper": [
      { id: "angular_dark_halos", en: "Small water-soaked dark brown angular spots with yellow halos", hi: "पीले घेरे वाले छोटे पानी-भीगे गहरे भूरे कोणीय धब्बे" },
      { id: "leaf_yellowing_drop", en: "Lower leaves turning yellow and dropping off prematurely", hi: "निचली पत्तियों का पीला पड़कर समय से पहले झड़ना" },
      { id: "healthy_green", en: "Glossy deep green leaves with healthy buds and no spots", hi: "चमकदार गहरी हरी पत्तियाँ, कोई धब्बा नहीं", isHealthy: true }
    ],
    "Grape": [
      { id: "reddish_black_dots", en: "Circular reddish-brown spots with dark edges & tiny black dots", hi: "गहरे किनारे और छोटे काले बिंदुओं वाले लाल-भूरे गोल धब्बे" },
      { id: "tiger_stripe_veins", en: "Tiger-stripe yellowing and scorching between leaf veins", hi: "पत्ती की नसों के बीच बाघ जैसी पीली-भूरी धारियाँ" },
      { id: "irregular_dark_blight", en: "Irregular dark brown-to-black dead patches causing leaf drop", hi: "अनियमित गहरे भूरे-काले सूखे धब्बे और पत्ती झड़ना" },
      { id: "healthy_green", en: "Lush green vine leaves with crisp margins and no spots", hi: "स्वस्थ हरी अंगूर की पत्तियाँ, कोई धब्बा या झुलसन नहीं", isHealthy: true }
    ],
    "Peach": [
      { id: "shot_hole_spots", en: "Reddish-purple spots that drop out leaving small shot-holes", hi: "लाल-बैंगनी धब्बे जो झड़कर पत्ती में छोटे छेद बना देते हैं" },
      { id: "pitted_fruit_spots", en: "Water-soaked angular leaf spots or cracked sunken spots on fruit", hi: "पानी-भीगे कोणीय पत्ती धब्बे या फलों पर धँसे हुए दाग" },
      { id: "healthy_green", en: "Vibrant green narrow leaves without holes or halos", hi: "स्वस्थ हरी पत्तियाँ, कोई छेद या धब्बा नहीं", isHealthy: true }
    ],
    "Cherry": [
      { id: "white_powdery_curling", en: "White to grayish powdery coating on leaves causing upward curl", hi: "पत्तियों पर सफेद आटे जैसी परत और ऊपर की ओर मुड़ना" },
      { id: "distorted_new_shoots", en: "New tender shoots twisted, yellowing, or covered in white fuzz", hi: "नई कोमल टहनियों का मुड़ना, पीला पड़ना या सफेद फफूंद" },
      { id: "healthy_green", en: "Clean dark green serrated leaves with no white powder", hi: "साफ़ गहरी हरी पत्तियाँ, कोई सफेद पाउडर नहीं", isHealthy: true }
    ],
    "Strawberry": [
      { id: "purple_scorched_spots", en: "Numerous small dark purple/red spots merging on leaves", hi: "पत्तियों पर आपस में मिलते अनेक गहरे बैंगनी-लाल धब्बे" },
      { id: "curled_dry_edges", en: "Leaves looking scorched, curled, and dried at the edges", hi: "पत्तियों का झुलसा हुआ, मुड़ा और किनारों से सूखा दिखना" },
      { id: "healthy_green", en: "Glossy deep green leaves with clean healthy crowns", hi: "चमकदार गहरी हरी स्वस्थ पत्तियाँ", isHealthy: true }
    ],
    "Squash": [
      { id: "white_talcum_powder", en: "White talcum-powder patches on upper or lower leaf surfaces", hi: "पत्ती की ऊपरी या निचली सतह पर सफेद पाउडर जैसे धब्बे" },
      { id: "yellow_brittle_leaves", en: "Leaves turning yellow, brown, and brittle under white coating", hi: "सफेद परत के नीचे पत्तियों का पीला, भूरा और भुरभुरा होना" },
      { id: "healthy_green", en: "Healthy vibrant green leaves free of white powder", hi: "स्वस्थ हरी पत्तियाँ, कोई सफेद पाउडर नहीं", isHealthy: true }
    ],
    "Orange (Citrus)": [
      { id: "asymmetrical_yellow_mottling", en: "Asymmetrical blotchy yellow mottling across leaf veins", hi: "पत्ती की नसों पर असमान पीले-हरे चितिदार धब्बे" },
      { id: "yellow_vein_lopsided_fruit", en: "Yellow corked veins, stunted growth, or bitter lopsided fruit", hi: "पीली नसें, धीमी बढ़वार या छोटे टेढ़े-कड़वे फल" },
      { id: "healthy_green", en: "Deep glossy green citrus leaves with uniform color", hi: "समान गहरी चमकदार हरी नींबू-संतरा पत्तियाँ", isHealthy: true }
    ],
    "Soybean": [
      { id: "healthy_green", en: "Broad vibrant green leaves with no spots or yellowing", hi: "चौड़ी स्वस्थ हरी पत्तियाँ, कोई धब्बा या पीलापन नहीं", isHealthy: true },
      { id: "mild_leaf_yellowing", en: "Scattered yellowing, small spots, or curling on leaves", hi: "पत्तियों पर हल्का पीलापन, छोटे धब्बे या मुड़ाव" }
    ],
    "Blueberry": [
      { id: "healthy_green", en: "Vibrant green leaves with smooth edges and no yellowing", hi: "स्वस्थ हरी पत्तियाँ, कोई पीलापन या धब्बा नहीं", isHealthy: true },
      { id: "mild_leaf_yellowing", en: "Yellowing between leaf veins or reddish-purple leaf spots", hi: "नसों के बीच पीलापन या लाल-बैंगनी धब्बे" }
    ],
    "Raspberry": [
      { id: "healthy_green", en: "Bright green leaves with silvery undersides and strong canes", hi: "स्वस्थ चमकीली हरी पत्तियाँ और मजबूत टहनियाँ", isHealthy: true },
      { id: "mild_leaf_yellowing", en: "Scattered leaf spotting, yellowing, or curled margins", hi: "पत्तियों पर छिटपुट धब्बे, पीलापन या मुड़े किनारे" }
    ]
  },

  careHi: {
    healthy: {
      symptoms: "पत्ती का रंग हरा और समान है। किसी भी प्रकार के धब्बे, फफूंद, सड़न या कीट क्षति के स्पष्ट लक्षण नहीं दिख रहे हैं।",
      management: "किसी दवा या छिड़काव की आवश्यकता नहीं है। नियमित रूप से जड़ों के पास संतुलित सिंचाई करें और सप्ताह में एक बार पत्तियों के ऊपर व नीचे की जाँच करते रहें।",
      prevention: "फसल चक्र अपनाएँ, खेत में खरपतवार न जमने दें, संतुलित खाद दें और पौधों के बीच हवा का अच्छा प्रवाह बनाए रखें।"
    },
    fungalBlight: {
      symptoms: "पत्तियों पर गहरे भूरे या काले धब्बे बनते हैं, जिनके चारों ओर पीला घेरा या गोल छल्ले दिख सकते हैं। नमी अधिक होने पर धब्बे तेजी से फैलकर पत्ती को सुखा देते हैं।",
      management: "1. सबसे पहले अधिक संक्रमित निचली पत्तियों को सावधानी से तोड़कर खेत से दूर नष्ट कर दें।\n2. ऊपर से सिंचाई बंद करें और केवल जड़ों के पास पानी दें ताकि पत्तियाँ सूखी रहें।\n3. कृषि सलाहकार के अनुसार अनुशंसित फफूंदनाशी (जैसे कॉपर-आधारित या मैंकोज़ेब/क्लोरॉथालोनिल) का सही मात्रा में छिड़काव करें।",
      prevention: "रोग-प्रतिरोधी किस्में लगाएँ, 2–3 साल का फसल चक्र अपनाएँ, पौधों में उचित दूरी रखें और कटाई के बाद फसल अवशेष साफ करें।"
    },
    lateBlight: {
      symptoms: "पत्तियों पर पानी से भीगे हुए गहरे हरे-भूरे अनियमित धब्बे दिखते हैं जो तेजी से काले पड़ जाते हैं। नम मौसम में पत्ती के नीचे सफेद रुई जैसी फफूंद दिख सकती है।",
      management: "1. यह रोग बहुत तेजी से फैलता है—तुरंत गंभीर रूप से प्रभावित पौधों या पत्तियों को हटाकर नष्ट करें।\n2. शाम को सिंचाई न करें और खेत में जलभराव रोकें।\n3. स्थानीय कृषि अधिकारी की सलाह से अनुशंसित पछेती झुलसा रोधी फफूंदनाशी का शीघ्र छिड़काव करें।",
      prevention: "प्रमाणित रोग-मुक्त बीज/कंद उपयोग करें, बारिश या कोहरे के मौसम में नियमित निगरानी रखें और पौधों के बीच हवा का अच्छा प्रवाह बनाए रखें।"
    },
    scabAndRot: {
      symptoms: "पत्तियों पर जैतूनी-हरे, भूरे या काले मखमली/सूखे धब्बे उभरते हैं। संक्रमण बढ़ने पर पत्तियाँ मुड़कर समय से पहले झड़ सकती हैं।",
      management: "1. पेड़ या बेल के नीचे गिरी हुई संक्रमित पत्तियों और सड़े फलों को इकट्ठा करके हटा दें।\n2. घनी टहनियों की हल्की छँटाई करें ताकि धूप और हवा अंदर तक पहुँचे।\n3. बागवानी विशेषज्ञ की सलाह से अनुशंसित फफूंदनाशी या नीम/कॉपर स्प्रे का उपयोग करें।",
      prevention: "मौसम के अंत में बाग की अच्छी सफाई करें, छँटाई के औज़ार कीटाणुरहित रखें और नई कोंपलें निकलते समय निगरानी करें।"
    },
    rust: {
      symptoms: "पत्तियों की ऊपरी या निचली सतह पर नारंगी, पीले या जंग जैसे भूरे उभरे हुए दाने (पस्ट्यूल) दिखाई देते हैं।",
      management: "1. शुरुआती अवस्था में अधिक संक्रमित पत्तियों को हटा दें और खेत से खरपतवार साफ करें।\n2. पत्तियों पर अनावश्यक नमी से बचें और संतुलित उर्वरक दें (अधिक नाइट्रोजन से बचें)।\n3. प्रकोप बढ़ने पर कृषि सलाहकार की सलाह से उपयुक्त रतुआ-रोधी फफूंदनाशी छिड़कें।",
      prevention: "रतुआ-प्रतिरोधी संकर किस्में चुनें, समय पर बुवाई करें और आसपास के वैकल्पिक मेज़बान पौधों/खरपतवारों को नियंत्रित रखें।"
    },
    powderyMildew: {
      symptoms: "पत्तियों की ऊपरी सतह पर सफेद या हल्के भूरे आटे जैसा पाउडर फैला हुआ दिखाई देता है, जिससे पत्तियाँ मुड़कर पीली पड़ सकती हैं।",
      management: "1. बहुत अधिक सफेद परत वाली पत्तियों को छँटाई कर अलग करें।\n2. पौधों के चारों ओर हवा का प्रवाह बढ़ाएँ और अधिक नाइट्रोजन खाद न दें।\n3. सुरक्षित सल्फर-आधारित स्प्रे, नीम का तेल या कृषि सलाह से अनुशंसित फफूंदनाशी का उपयोग करें।",
      prevention: "पौधों को पर्याप्त धूप वाली जगह पर लगाएँ, उचित दूरी रखें और सुबह के समय जड़ों के पास सिंचाई करें।"
    },
    bacterial: {
      symptoms: "पत्तियों पर छोटे, गहरे भूरे से काले पानी-भीगे धब्बे बनते हैं जिनके किनारे हल्के पीले हो सकते हैं। धब्बे जुड़कर पत्ती में छेद या झुलसन पैदा करते हैं।",
      management: "1. गीले पौधों के बीच काम करने से बचें क्योंकि इससे जीवाणु अन्य पौधों में फैलते हैं।\n2. संक्रमित पत्तियाँ हटाएँ और हाथों व औज़ारों को अच्छी तरह धोएँ।\n3. कृषि सलाहकार के अनुसार कॉपर-आधारित जीवाणुनाशी स्प्रे का समय पर उपयोग करें।",
      prevention: "रोग-मुक्त प्रमाणित बीज प्रयोग करें, टपक सिंचाई (ड्रिप) अपनाएँ और एक ही परिवार की फसल लगातार उसी खेत में न लगाएँ।"
    },
    viralAndGreening: {
      symptoms: "पत्तियाँ मुड़ जाती हैं, सिकुड़ती हैं या उन पर हल्के-गहरे हरे/पीले धब्बों (मोज़ेक/चितिदार) का पैटर्न बन जाता है और पौधे की बढ़वार रुक जाती है।",
      management: "1. वायरस का सीधा रासायनिक इलाज नहीं होता—संक्रमण रोकने के लिए गंभीर रूप से बीमार पौधों को उखाड़कर नष्ट करें।\n2. रस चूसने वाले कीटों (सफेद मक्खी, माहू/एफिड, सिला) को पीले चिपचिपे जाल या नीम तेल से नियंत्रित करें।\n3. स्वस्थ पौधों को छूने से पहले हाथ और औज़ार साबुन से धोएँ।",
      prevention: "वायरस-प्रतिरोधी किस्में लगाएँ, नर्सरी को कीट-जाल (इंसेक्ट नेट) से सुरक्षित रखें और खेत के चारों ओर खरपतवार हटाएँ।"
    },
    pest: {
      symptoms: "पत्तियों पर बारीक पीले-सफेद बिंदु (स्टिपलिंग) दिखते हैं और पत्ती के नीचे महीन जाले या बहुत छोटे रेंगने वाले लाल/पीले कीट (माइट्स) नज़र आते हैं।",
      management: "1. पत्तियों के निचले हिस्से पर साफ़ पानी की हल्की धार या नीम के तेल / कीटनाशक साबुन का छिड़काव करें।\n2. गंभीर प्रकोप की स्थिति में कृषि सलाहकार की सलाह से अनुशंसित माइटनाशी (एकेरीसाइड) उपयोग करें।\n3. पौधों को सूखे के तनाव से बचाएँ क्योंकि गर्म व सूखे मौसम में मकड़ी तेजी से बढ़ती है।",
      prevention: "पौधों में पर्याप्त नमी बनाए रखें, खेत की धूल कम करें और मित्र कीटों को नुकसान पहुँचाने वाले अनावश्यक कीटनाशकों से बचें।"
    }
  },

  severityStages: {
    en: {
      healthy: {
        label: "Healthy (No Damage)",
        shortTitle: "Healthy",
        shortSub: "No Damage",
        urgency: "Leaf foliage looks healthy with no visible disease damage. Continue balanced root-zone watering and routine weekly leaf checks."
      },
      early: {
        label: "Early Stage (Mild)",
        shortTitle: "Early Stage",
        shortSub: "Mild",
        urgency: "Caught early with localized leaf spots. Prune the few affected leaves promptly, keep foliage dry, and apply a gentle organic or preventative spray to halt spread."
      },
      moderate: {
        label: "Moderate Spread",
        shortTitle: "Moderate",
        shortSub: "Spread",
        urgency: "Active infection spreading across the leaf surface. Remove damaged leaves, improve air circulation between plants, and start targeted treatment right away."
      },
      severe: {
        label: "Severe Infection",
        shortTitle: "Severe",
        shortSub: "Infection",
        urgency: "Heavy leaf damage detected. Isolate affected plants immediately, remove and dispose of severely infected leaves away from the field (do not compost), and begin targeted treatment or consult your local agriculture advisor."
      }
    },
    hi: {
      healthy: {
        label: "स्वस्थ (कोई नुकसान नहीं)",
        shortTitle: "स्वस्थ",
        shortSub: "कोई नुकसान नहीं",
        urgency: "पत्ती स्वस्थ दिखाई दे रही है और किसी रोग का नुकसान नहीं है। जड़ के पास नियमित सिंचाई और साप्ताहिक निगरानी जारी रखें।"
      },
      early: {
        label: "शुरुआती चरण (हल्का संक्रमण)",
        shortTitle: "शुरुआती चरण",
        shortSub: "हल्का",
        urgency: "रोग शुरुआती अवस्था में है। धब्बेदार पत्तियों को तुरंत तोड़कर हटा दें, पत्तियों को सूखा रखें और फैलाव रोकने के लिए हल्का जैविक या निवारक छिड़काव करें।"
      },
      moderate: {
        label: "मध्यम फैलाव",
        shortTitle: "मध्यम",
        shortSub: "फैलाव",
        urgency: "संक्रमण पत्ती पर सक्रिय रूप से फैल रहा है। प्रभावित पत्तियाँ हटाएँ, पौधों के बीच हवा का प्रवाह बढ़ाएँ और तुरंत लक्षित उपचार शुरू करें।"
      },
      severe: {
        label: "गंभीर संक्रमण",
        shortTitle: "गंभीर",
        shortSub: "संक्रमण",
        urgency: "पत्ती को भारी नुकसान पहुँचा है। प्रभावित पौधों को तुरंत अलग करें, अत्यधिक संक्रमित पत्तियों को खेत से दूर नष्ट करें (खाद में न डालें), और तुरंत लक्षित इलाज शुरू करें या स्थानीय कृषि सलाहकार से संपर्क करें।"
      }
    }
  },

  weatherTips: {
    en: {
      highFungal: "High humidity or rain ahead speeds up fungal and bacterial spread—apply protective treatment before rain washes it off and avoid overhead watering.",
      highGeneral: "Humid or rainy conditions raise the chance of rapid leaf rot—keep fields well drained, avoid handling wet foliage, and protect plants before rain.",
      highHealthy: "Your plant looks healthy, but high humidity or incoming rain increases fungal outbreak risk—water only at the root zone and scout lower leaves after rain.",
      moderatePest: "Warm conditions favor fast spider mite and pest multiplication—spray neem oil or insecticidal soap on leaf undersides early in the morning.",
      moderateDisease: "Moderate humidity allows active lesions to spread slowly—remove spotted leaves, keep plants well spaced for airflow, and follow treatment promptly.",
      moderateHealthy: "Mild humidity creates a moderate preventive watch—keep foliage dry overnight and inspect both sides of leaves twice a week.",
      lowDisease: "Dry, clear weather slows down pathogen spread—great window to prune damaged leaves and apply targeted treatment evenly.",
      lowHealthy: "Dry, clear conditions mean low outbreak risk right now—continue routine root-zone watering and weekly leaf monitoring."
    },
    hi: {
      highFungal: "अधिक नमी या बारिश से फफूंद और जीवाणु तेजी से फैलते हैं—बारिश से पहले सुरक्षित छिड़काव करें और पत्तियों पर ऊपर से पानी न डालें।",
      highGeneral: "नम और बारिश वाला मौसम पत्ती सड़न बढ़ा सकता है—खेत में जल निकासी रखें, गीले पौधों को न छुएँ और बारिश से पहले फसल बचाएँ।",
      highHealthy: "पौधा अभी स्वस्थ है, लेकिन अधिक नमी या बारिश से फफूंद का खतरा बढ़ सकता है—केवल जड़ों में सिंचाई करें और बारिश के बाद निचली पत्तियाँ जाँचें।",
      moderatePest: "गर्म मौसम में मकड़ी (माइट्स) और कीट तेजी से बढ़ते हैं—सुबह के समय पत्तियों के निचले हिस्से पर नीम तेल या कीटनाशक साबुन का छिड़काव करें।",
      moderateDisease: "मध्यम नमी में रोग धीरे-धीरे फैल सकता है—धब्बेदार पत्तियाँ हटाएँ, हवा का प्रवाह बढ़ाएँ और समय पर उपचार शुरू करें।",
      moderateHealthy: "हल्की नमी में सावधानी उपयोगी है—रात में पत्तियाँ सूखी रखें और सप्ताह में दो बार पत्तियों के दोनों तरफ़ जाँच करें।",
      lowDisease: "सूखा और साफ़ मौसम रोग के फैलाव को धीमा करता है—यह संक्रमित पत्तियाँ हटाने और दवा का समान छिड़काव करने का अच्छा समय है।",
      lowHealthy: "मौसम सूखा और साफ़ होने से रोग फैलने का जोखिम कम है—जड़ के पास नियमित सिंचाई और साप्ताहिक निगरानी जारी रखें।"
    }
  },

  translateSeverityStage(stageKey, fallbackLabel, fallbackUrgency, lang) {
    const bucket = this.severityStages[lang === "hi" ? "hi" : "en"] || this.severityStages.en;
    const entry = bucket[stageKey];
    if (entry) return entry;
    return {
      label: fallbackLabel || bucket.early.label,
      shortTitle: bucket.early.shortTitle,
      shortSub: bucket.early.shortSub,
      urgency: fallbackUrgency || bucket.early.urgency
    };
  },

  translateCrop(cropName, lang) {
    if (lang !== "hi") return cropName;
    return this.cropsHi[cropName] || cropName;
  },

  translateCondition(rawClass, fallbackCondition, lang) {
    if (lang !== "hi") return fallbackCondition;
    if (rawClass && this.rawClassHi[rawClass]) return this.rawClassHi[rawClass];
    return fallbackCondition;
  },

  getHindiCareGuide(rawClass, status) {
    const rc = (rawClass || "").toLowerCase();
    const st = (status || "").toLowerCase();
    if (st === "healthy" || rc.includes("healthy")) return this.careHi.healthy;
    if (st.includes("pest") || rc.includes("spider_mite")) return this.careHi.pest;
    if (rc.includes("late_blight")) return this.careHi.lateBlight;
    if (rc.includes("powdery_mildew")) return this.careHi.powderyMildew;
    if (rc.includes("rust")) return this.careHi.rust;
    if (rc.includes("bacterial")) return this.careHi.bacterial;
    if (rc.includes("virus") || rc.includes("greening") || rc.includes("haunglongbing")) return this.careHi.viralAndGreening;
    if (rc.includes("scab") || rc.includes("black_rot") || rc.includes("esca")) return this.careHi.scabAndRot;
    return this.careHi.fungalBlight;
  }
};
