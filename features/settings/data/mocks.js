/* Helper, not on class diagram · what the app fakes, for Settings' "What's mocked" list (the prototype's MOCKS): its name, where it shows and what the real thing needs */

// "Phone notifications" says where the banner comes from: the prototype's Preview button for it isn't built (V4 has no link for it)
export const MOCKS = [
  { name: 'Receipt scanning', where: 'Scan receipt; Receipt summary (amber lines, proposed use-by dates, greyed non-food)', real: 'Camera capture, OCR of the receipt with a confidence for each line, matching each line to a food, use-by dates from the product type and shop data, prices and totals.' },
  { name: 'Video import', where: 'Saved > Upload from TikTok / Instagram, then Check recipe', real: 'Fetch the video, transcribe the audio and captions, pull out ingredients with amounts and the steps.' },
  { name: 'Shared from TikTok', where: 'Home (From TikTok)', real: 'A share extension (iOS) or intent filter (Android), so sharing a video to PanPan opens it with the link.' },
  { name: 'Nutrition label scanning', where: 'Food macros (Scan label), My Macros (Scan a food label)', real: 'OCR of the nutrition panel: calories, protein, carbs and fat per portion.' },
  { name: 'Food database values', where: 'My Macros search (the ~ numbers), food macros, the ~ calories on the list and receipt, food cards', real: 'A nutrition database lookup by name or barcode (for example UK CoFID or Open Food Facts).' },
  { name: 'Timer alerts with the app closed', where: 'Cook with phone, Cook with AR (the timer on a step)', real: 'Schedule a local notification when a timer starts, so it alerts with the app closed or the phone locked.' },
  { name: 'Phone notifications', where: 'The banner shortly after the app opens, and when more food starts going off', real: 'Push notifications (APNs or FCM) scheduled from each food’s use-by date and the alert period.' },
  { name: 'Smartwatch', where: 'Settings > Use-soon alerts > Pair smartwatch', real: 'A companion watch app (watchOS or Wear OS) that shows the alert with Keep and Bin actions.' },
  { name: 'Make something up', where: 'Recipe ideas > Make something up (Generated recipes)', real: 'A recipe generator (for example a language model) given your picks, what you have, your cookware and diet, with checks that the method and amounts are safe.' },
  { name: 'Cook with AR', where: 'Cook with AR: the counter picture, finding the counter, tracking lost (the Lose tracking test button), measuring with Pour, the approximate reading, and Send to headset', real: 'The camera feed with ARKit or ARCore surface finding and anchors, tracking state from the AR session, a connected kitchen scale or depth sensing for amounts, and a link to an AR headset.' },
];
