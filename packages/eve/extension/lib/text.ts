/**
 * Every word the extension's own cards and notices put in front of a person,
 * in Thai and in English. A customer sees the language they write in
 * (`lib/language.ts`); the sales group sees the mount's `language.salesGroup`.
 *
 * Words that reach the agent as the customer's own, such as a tapped button's
 * sentence, are here too, so the agent hears the customer's language.
 */

import type { Language } from "@mintelligence/eve-line-sales-core";

const th = {
  // The demo form
  formCaption: (step: number) => `นัดเดโม · ขั้นที่ ${step}/3`,
  formAltText: (step: number, title: string) => `นัดเดโม ขั้นที่ ${step}/3: ${title}`,
  formIntro: "เลือกทีละขั้นในการ์ดด้านล่างได้เลยครับ",
  topicTitle: "อยากดูเดโมเรื่องไหน",
  dateTitle: "วันไหนสะดวก",
  slotTitle: "ช่วงเวลาไหนสะดวก",
  pickDay: "📅 เลือกวันที่",
  noDay: "ยังไม่ระบุวัน",
  /** What a tapped topic says in the chat, and how the finished form tells the agent. */
  wantsTopic: (topic: string) => `อยากดูเดโมเรื่อง ${topic}`,
  noDaySaid: "ยังไม่ระบุวันที่สะดวก",
  daySaid: (day: string, isoDay: string) => `วันที่สะดวก: ${day} (${isoDay})`,
  formExpired: 'การ์ดนี้หมดเวลาแล้วครับ พิมพ์ "ขอนัดเดโม" เพื่อเริ่มใหม่ได้เลย',
  dayNotBookable: "วันที่นี้เลือกไม่ได้ครับ เลือกวันตั้งแต่พรุ่งนี้เป็นต้นไปในการ์ดด้านบนได้เลย",

  // Card rows
  topic: "เรื่อง",
  date: "วันที่",
  notSet: "ยังไม่ระบุ",
  name: "ชื่อ",
  company: "บริษัท",
  phone: "โทร",
  email: "อีเมล",
  interest: "อยากดู",
  preferredDay: "วันที่สะดวก",
  note: "หมายเหตุ",
  reference: "เลขอ้างอิง",
  handledBy: "ผู้ดูแล",
  customer: "ลูกค้า",
  newPreferredDay: "วันใหม่ที่สะดวก",
  /** Who took a request, when LINE gave no name. */
  salesTeam: "ทีมขาย",

  // The summary to confirm
  summaryAltText: (company: string) => `สรุปคำขอนัดเดโมของ ${company} กดยืนยัน แก้ไข หรือยกเลิก`,
  summaryCaption: "ตรวจสอบก่อนส่งให้ทีมขาย",
  summaryTitle: "สรุปคำขอนัดเดโม",
  summaryPrivacy: "ข้อมูลนี้ใช้เพื่อให้ทีมขายติดต่อกลับเรื่องเดโมเท่านั้น",
  confirm: "ยืนยัน",
  confirmSaid: "ยืนยันข้อมูล",
  /** What a tap on confirm tells the agent. */
  confirmToAgent: "ยืนยันข้อมูลถูกต้อง บันทึกคำขอได้เลย",
  edit: "แก้ไข",
  editSaid: "ขอแก้ไขข้อมูล",
  cancel: "ยกเลิก",
  cancelSaid: "ยกเลิกการขอนัดเดโม",
  summaryStale: 'สรุปนี้ใช้ไม่ได้แล้วครับ อาจบันทึกไปแล้วหรือมีสรุปที่ใหม่กว่า ถ้าต้องการนัดใหม่พิมพ์ "ขอนัดเดโม" ได้เลย',
  summarySaving: "กำลังบันทึกคำขอนี้อยู่ครับ รอสักครู่",

  // The saved request
  savedAltText: (reference: string) => `บันทึกคำขอนัดเดโมแล้ว เลขอ้างอิง ${reference}`,
  savedCaption: "บันทึกคำขอนัดเดโมแล้ว",
  savedNext: "ทีมขายจะส่งวันและเวลานัดมาในแชตนี้ให้กดยืนยันครับ แจ้งเลขอ้างอิงนี้ได้ถ้าติดต่อทีมขาย",

  // The sales group
  newRequestAltText: (reference: string, company: string) => `คำขอเดโมใหม่ ${reference} · ${company}`,
  newRequestCaption: (reference: string) => `คำขอเดโมใหม่ · ${reference}`,
  rescheduleAltText: (reference: string, company: string) => `ลูกค้าขอเลื่อนนัด ${reference} · ${company}`,
  rescheduleCaption: (reference: string) => `ขอเลื่อนนัด · ${reference}`,
  take: "✋ รับเรื่อง",
  takeSaid: (reference: string) => `รับเรื่อง ${reference}`,
  book: "📅 นัดวันเดโม",
  openLead: "เปิด Lead ใน Salesforce",
  notFound: (reference: string) => `ไม่พบคำขอ ${reference} แล้ว อาจหมดอายุในระบบของบอท`,
  alreadyTaken: (reference: string, name: string) => `${reference} มีคุณ${name} รับเรื่องไปแล้วครับ`,
  taken: (name: string, reference: string, company: string) =>
    `✋ คุณ${name} รับเรื่อง ${reference} (${company}) กด "นัดวันเดโม" ในการ์ดเพื่อส่งวันนัดให้ลูกค้า`,
  badTime: (value: string) => `วันเวลานัด ${value} ใช้ไม่ได้ เลือกวันเวลาที่ยังไม่ผ่านมาอีกครั้งครับ`,
  dateNotSaved: (reference: string) =>
    `บันทึกวันนัด ${reference} ลง Salesforce ไม่สำเร็จ จึงยังไม่ได้แจ้งลูกค้า ลองกดนัดวันอีกครั้งครับ`,
  bookedNotFromLine: (reference: string, when: string) =>
    `📅 บันทึกนัด ${reference} ${when} แล้ว คำขอนี้ไม่ได้มาจาก LINE จึงต้องแจ้งลูกค้าเองครับ`,
  customerNotTold: (reference: string, when: string) =>
    `📅 บันทึกนัด ${reference} ${when} ใน Salesforce แล้ว แต่ส่งข้อความหาลูกค้าใน LINE ไม่สำเร็จ ` +
    "รบกวนแจ้งลูกค้าทางโทรศัพท์หรืออีเมลครับ",
  booked: (reference: string, company: string, when: string) =>
    `📅 นัด ${reference} (${company}) ${when} แล้ว ส่งให้ลูกค้ากดยืนยันใน LINE แล้วครับ`,
  customerConfirmed: (reference: string, company: string, when: string) =>
    `✅ ลูกค้ายืนยันนัด ${reference} (${company}) ${when}`,
  statusNotSaved: " (อัปเดตสถานะใน Salesforce ไม่สำเร็จ รบกวนแก้ใน Lead เอง)",

  // The customer's appointment
  appointmentAltText: (when: string) => `ทีมขายนัดเดโม ${when} กดยืนยันหรือขอเลื่อนได้`,
  appointmentCaption: (company: string) => `นัดเดโมกับ ${company}`,
  appointmentChangedCaption: "เปลี่ยนวันนัดเดโม",
  appointmentAsk: "ทีมขายนัดเดโมตามวันเวลานี้ สะดวกไหมครับ",
  accept: "ยืนยันนัด",
  acceptSaid: "ยืนยันนัดเดโม",
  anotherDay: "ขอเลื่อน",
  anotherDaySaid: "ขอเลื่อนนัด",
  newDayAltText: "เลือกวันใหม่ที่สะดวก",
  pickNewDay: "📅 เลือกวันใหม่",
  newDayAsk: "เลือกวันใหม่ที่สะดวก แล้วทีมขายจะส่งเวลานัดมาให้ยืนยันอีกครั้งครับ",
  alreadyConfirmed: "ยืนยันนัดนี้ไว้แล้วครับ แล้วพบกันครับ",
  awaitingNewTime: "นัดนี้กำลังรอทีมขายส่งวันเวลาใหม่ครับ ได้แล้วจะแจ้งในแชตนี้",
  confirmed: (when: string) => `ยืนยันนัดเดโม ${when} เรียบร้อยครับ ทีมขายจะติดต่อไปก่อนถึงวันนัด`,
  newDayNotBookable: 'วันที่นี้เลือกไม่ได้ครับ ลองกด "ขอเลื่อน" แล้วเลือกวันใหม่อีกครั้ง',
  newDayRequested: (day: string) => `ส่งคำขอเลื่อนเป็น ${day} ให้ทีมขายแล้วครับ ทีมขายจะส่งเวลานัดใหม่มาในแชตนี้`,

  // Groups the bot is invited to
  joinedSalesGroup: "พร้อมแจ้งคำขอเดโมในกลุ่มนี้แล้วครับ",
  joinedOtherGroup: (groupId: string) =>
    `ถ้าจะให้บอทแจ้งคำขอเดโมในกลุ่มนี้ ตั้ง Group ID ${groupId} เป็นกลุ่มทีมขายของบอท แล้ว deploy ใหม่ครับ`,
  leavingGroup: "บอทนี้ตอบลูกค้าในแชตส่วนตัวเท่านั้น ขอออกจากกลุ่มนี้นะครับ",

  // The Lead's Description, for the sales team
  leadRequested: (reference: string) => `ขอเดโมผ่านแชต LINE · เลขอ้างอิง ${reference}`,
  leadInterest: "สนใจ",
  leadPreferredDay: "วันที่สะดวก",
  leadPreferredTime: "ช่วงเวลาที่สะดวก",
  leadNote: "หมายเหตุ",
  leadLineName: "ชื่อใน LINE",
};

/** The words of one language. */
export type Text = typeof th;

const en: Text = {
  // The demo form
  formCaption: (step) => `Book a demo · Step ${step}/3`,
  formAltText: (step, title) => `Book a demo, step ${step}/3: ${title}`,
  formIntro: "Pick one step at a time in the card below.",
  topicTitle: "What would you like to see?",
  dateTitle: "Which day suits you?",
  slotTitle: "What time of day suits you?",
  pickDay: "📅 Pick a day",
  noDay: "Not sure yet",
  wantsTopic: (topic) => `I'd like a demo of ${topic}`,
  noDaySaid: "No preferred day yet",
  daySaid: (day, isoDay) => `Preferred day: ${day} (${isoDay})`,
  formExpired: 'This card has expired. Type "book a demo" to start again.',
  dayNotBookable: "That day can't be picked. Pick a day from tomorrow on in the card above.",

  // Card rows
  topic: "Topic",
  date: "Date",
  notSet: "Not set",
  name: "Name",
  company: "Company",
  phone: "Phone",
  email: "Email",
  interest: "Demo of",
  preferredDay: "Preferred day",
  note: "Note",
  reference: "Reference",
  handledBy: "Handled by",
  customer: "Customer",
  newPreferredDay: "New preferred day",
  salesTeam: "Sales team",

  // The summary to confirm
  summaryAltText: (company) => `Demo request summary for ${company}: confirm, edit or cancel`,
  summaryCaption: "Check before it goes to our sales team",
  summaryTitle: "Demo request summary",
  summaryPrivacy: "We use these details only for our sales team to contact you about the demo.",
  confirm: "Confirm",
  confirmSaid: "Confirm my details",
  confirmToAgent: "The details are correct. Please save my request.",
  edit: "Edit",
  editSaid: "I'd like to change my details",
  cancel: "Cancel",
  cancelSaid: "Cancel my demo request",
  summaryStale:
    'This summary can no longer be used: it may already be saved, or there is a newer one. To book again, type "book a demo".',
  summarySaving: "Saving this request, one moment please.",

  // The saved request
  savedAltText: (reference) => `Demo request saved, reference ${reference}`,
  savedCaption: "Demo request saved",
  savedNext:
    "Our sales team will send a date and time in this chat for you to confirm. Quote this reference if you contact them.",

  // The sales group
  newRequestAltText: (reference, company) => `New demo request ${reference} · ${company}`,
  newRequestCaption: (reference) => `New demo request · ${reference}`,
  rescheduleAltText: (reference, company) => `Customer asks for another day ${reference} · ${company}`,
  rescheduleCaption: (reference) => `Another day · ${reference}`,
  take: "✋ Take it",
  takeSaid: (reference) => `Taking ${reference}`,
  book: "📅 Book a date",
  openLead: "Open the Lead in Salesforce",
  notFound: (reference) => `Request ${reference} can no longer be found. It may have expired in the bot's records.`,
  alreadyTaken: (reference, name) => `${name} has already taken ${reference}.`,
  taken: (name, reference, company) =>
    `✋ ${name} took ${reference} (${company}). Tap "Book a date" on the card to send the customer a date.`,
  badTime: (value) => `${value} can't be booked. Pick a date and time that hasn't passed yet.`,
  dateNotSaved: (reference) =>
    `Couldn't save the date for ${reference} in Salesforce, so the customer hasn't been told. Try booking the date again.`,
  bookedNotFromLine: (reference, when) =>
    `📅 ${reference} booked for ${when}. This request didn't come from LINE, so please tell the customer yourself.`,
  customerNotTold: (reference, when) =>
    `📅 ${reference} booked for ${when} in Salesforce, but the LINE message to the customer failed. ` +
    "Please tell them by phone or email.",
  booked: (reference, company, when) =>
    `📅 ${reference} (${company}) booked for ${when}. Sent to the customer to confirm in LINE.`,
  customerConfirmed: (reference, company, when) => `✅ The customer confirmed ${reference} (${company}) for ${when}`,
  statusNotSaved: " (couldn't update the status in Salesforce; please change it on the Lead)",

  // The customer's appointment
  appointmentAltText: (when) => `Demo booked for ${when}: confirm, or ask for another day`,
  appointmentCaption: (company) => `Demo with ${company}`,
  appointmentChangedCaption: "New demo date",
  appointmentAsk: "Our sales team has booked your demo for this date and time. Does it suit you?",
  accept: "Confirm",
  acceptSaid: "Confirm the demo",
  anotherDay: "Another day",
  anotherDaySaid: "I'd like another day",
  newDayAltText: "Pick another day",
  pickNewDay: "📅 Pick a new day",
  newDayAsk: "Pick a day that suits you, and our sales team will send a new time to confirm.",
  alreadyConfirmed: "You've already confirmed this demo. See you then!",
  awaitingNewTime: "This demo is waiting for our sales team to send a new date and time. We'll let you know in this chat.",
  confirmed: (when) => `Your demo on ${when} is confirmed. Our sales team will be in touch before the day.`,
  newDayNotBookable: 'That day can\'t be picked. Tap "Another day" and pick a new one.',
  newDayRequested: (day) => `We've asked our sales team for ${day}. They'll send a new time in this chat.`,

  // Groups the bot is invited to
  joinedSalesGroup: "Ready to post demo requests in this group.",
  joinedOtherGroup: (groupId) =>
    `To have the bot post demo requests in this group, set Group ID ${groupId} as the bot's sales group and redeploy.`,
  leavingGroup: "This bot only answers customers in one-to-one chats, so it is leaving this group.",

  // The Lead's Description, for the sales team
  leadRequested: (reference) => `Demo requested in a LINE chat · Reference ${reference}`,
  leadInterest: "Interested in",
  leadPreferredDay: "Preferred day",
  leadPreferredTime: "Preferred time",
  leadNote: "Note",
  leadLineName: "LINE name",
};

const TEXT: Record<Language, Text> = { en, th };

/** The words for cards and notices in a language. */
export const text = (language: Language): Text => TEXT[language];
