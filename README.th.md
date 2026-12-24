# eve LINE Sales Extension

ตอบลูกค้าใน LINE Official Account รับนัดเดโมด้วยการ์ด Flex ทีละขั้นแล้วบันทึกเป็น Salesforce Lead และให้ทีมขายนัดวันจากกลุ่ม LINE ทำเป็น extension สำหรับ agent ที่สร้างด้วย [eve](https://eve.dev) โดยมีบอทของ M Intelligence เป็นตัวอย่าง

[![CI](https://github.com/mintelligence-dev/eve-line-sales-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/mintelligence-dev/eve-line-sales-extension/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![eve](https://img.shields.io/badge/eve-1.11-black)](https://eve.dev)
[![LINE](https://img.shields.io/badge/LINE-Messaging%20API-06C755?logo=line&logoColor=white)](https://developers.line.biz/en/docs/messaging-api/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![eve on npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales?label=eve)](https://www.npmjs.com/package/@mintelligence/eve-line-sales)
[![core on npm](https://img.shields.io/npm/v/@mintelligence/eve-line-sales-core?label=core)](https://www.npmjs.com/package/@mintelligence/eve-line-sales-core)

[English](README.md) · **ภาษาไทย**

ติดตั้งบอทตัวอย่างเป็นของคุณเอง ปุ่มจะถาม LINE channel และ key ของ AI Gateway แล้วสร้าง Redis ให้ ([ทีละขั้น](#ติดตั้งบอทตัวอย่าง)):

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-line-sales-extension&root-directory=examples%2Fmintel-line-agent&project-name=mintel-line-agent&repository-name=mintel-line-agent&env=LINE_CHANNEL_ACCESS_TOKEN%2CLINE_CHANNEL_SECRET%2CAI_GATEWAY_API_KEY&envDescription=LINE_CHANNEL_ACCESS_TOKEN%20and%20LINE_CHANNEL_SECRET%3A%20LINE%20Developers%20Console%20%3E%20your%20Messaging%20API%20channel.%20AI_GATEWAY_API_KEY%3A%20Vercel%20%3E%20AI%20Gateway%20%3E%20API%20Keys%2C%20with%20a%20budget.%20Redis%20%28Upstash%29%20is%20added%20on%20this%20page%3B%20Salesforce%20and%20the%20sales%20team%27s%20LINE%20group%20are%20optional%20%28see%20README%29.&envLink=https%3A%2F%2Fgithub.com%2Fmintelligence-dev%2Feve-line-sales-extension%23environment-variables&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22allowConnectExistingProduct%22%3Atrue%7D%5D)

> เปลี่ยนชื่อแพ็กเกจแล้ว: `@eve-line-sales-extension/eve` เป็น `@mintelligence/eve-line-sales` และ `@eve-line-sales-extension/core` เป็น `@mintelligence/eve-line-sales-core` ดู[บันทึกการเปลี่ยนแปลง](CHANGELOG.md)

## ใน repo นี้มีอะไร

| | คืออะไร | ใช้ยังไง |
|---|---|---|
| [`packages/eve`](packages/eve) | eve extension: ช่องทาง LINE, tool นัดเดโม 3 ตัว, instructions ขั้นตอนนัด, การ์ดนัดเดโมและการ์ดกลุ่มทีมขาย และคำสั่ง `!` (เปิดได้) | `eve add` คำสั่งเดียว ([เริ่มใช้](#เริ่มใช้-ใส่ใน-agent-ของคุณ)) |
| [`packages/core`](packages/core) | กติกาล้วนๆ ไม่ผูก LINE หรือ eve: วันที่แบบเวลากรุงเทพ การตรวจข้อมูลคำขอนัด และ Salesforce client สำหรับ Lead | `npm install @mintelligence/eve-line-sales-core` |
| [`examples/mintel-line-agent`](examples/mintel-line-agent) | บอทของ M Intelligence ที่สร้างบน extension: ข้อมูลบริษัท การ์ดสำเร็จรูป และปุ่มลัด | [ติดตั้งของคุณเอง](#ติดตั้งบอทตัวอย่าง) |
| [`salesforce/`](salesforce) | metadata ของ org: External Client App, ช่อง Demo ใน Lead และ permission set | [ตั้งค่า Salesforce](#ตั้งค่า-salesforce) |

## ทำงานยังไง

```
ลูกค้า ── LINE ──▶ /eve/v1/line ── adapter: ตรวจลายเซ็น · เก็บ reply token ใน Redis
                        │
                        ├─ คำสั่ง ! · ปุ่มการ์ดสำเร็จรูป · การ์ดนัดทีละขั้น ──▶ ตอบทันที ไม่ผ่าน AI
                        │
                        └─ eve agent ── offer_demo_form · show_demo_summary · record_demo_request
                                                                   │
ลูกค้า ◀── คำตอบ + การ์ด (reply) ◀─────────────┘           Salesforce Lead
                                                                   │
กลุ่ม LINE ทีมขาย ◀── การ์ดคำขอใหม่ ── รับเรื่อง · นัดวัน ──▶ ลูกค้ายืนยัน / ขอเลื่อน ──▶ อัปเดต Lead
```

1. **ตอบคำถามลูกค้าใน LINE** เรื่องบริษัท บริการ และตัวอย่างลูกค้า ในภาษาเดียวกับที่ลูกค้าพิมพ์ จากข้อมูลใน `examples/mintel-line-agent/agent/instructions/` คำตอบสั้นเป็นข้อความ คำตอบที่มีหลายหัวข้อหรือตารางเป็นการ์ด Flex
2. **การ์ดต้อนรับและการ์ดสำเร็จรูป** ทักครั้งแรกได้การ์ด ดูบริการ / ตัวอย่างลูกค้า / ติดต่อทีมขาย ซึ่งตอบทันทีโดยไม่ผ่าน AI และมีปุ่มลัดใต้ทุกคำตอบ **การ์ดทุกใบใช้ภาษาตามลูกค้า** ลูกค้าพิมพ์ไทยได้การ์ดภาษาไทย พิมพ์อังกฤษได้การ์ดภาษาอังกฤษ ส่วนการ์ดในกลุ่มทีมขายใช้ภาษาของทีม (ค่าเริ่มต้นภาษาไทย)
3. **นัดเดโม** การ์ดทีละขั้น 3 ใบ (เรื่องที่อยากดู → วันที่จากปฏิทิน LINE → ช่วงเวลา) → การ์ดสรุปให้กด **ยืนยัน / แก้ไข / ยกเลิก** → บันทึกเป็น **Salesforce Lead** และส่งการ์ดเลขอ้างอิงให้ลูกค้า
4. **ทีมขายนัดวันจากกลุ่ม LINE** คำขอใหม่ขึ้นเป็นการ์ดในกลุ่มทีมขาย มีปุ่ม **รับเรื่อง** / **นัดวันเดโม** / **เปิด Lead ใน Salesforce** พอนัดแล้วลูกค้าได้การ์ดให้ **ยืนยัน** หรือ **ขอเลื่อน** และ Lead อัปเดตตามทุกขั้น
5. **คำสั่งโชว์ฟีเจอร์** ข้อความที่ขึ้นต้นด้วย `!` ตอบด้วยตัวอย่างสำเร็จรูปภาษาอังกฤษโดยไม่ผ่าน AI ครบทุกแบบที่ LINE แสดงได้ (`!help` ดูเมนู)
6. **ไม่บอกราคา ไม่แต่งข้อมูล** เรื่องที่ไม่มีข้อมูลหรือขอคุยกับคน ส่งต่อช่องทางติดต่อทีมขาย

## หลักความปลอดภัย

| กฎ | บังคับใช้อย่างไร |
|---|---|
| webhook ปลอมไม่ได้ | adapter ตรวจ `x-line-signature` ด้วย `LINE_CHANNEL_SECRET` · event ที่ LINE ส่งซ้ำถูกตัดด้วย `webhookEventId` ใน Redis |
| AI ไม่บอกราคา ไม่แต่งข้อมูล ไม่รับปากแทนบริษัท ไม่ขอข้อมูลอ่อนไหว | กติกาใน `examples/mintel-line-agent/agent/instructions.md` · ข้อมูลบริษัทมาจากไฟล์ใน `examples/mintel-line-agent/agent/instructions/` เท่านั้น ไม่ดึงเว็บตอนตอบ |
| คำขอเดียวไม่กลายเป็น Lead 2 ใบ | การ์ดสรุปยืนยันได้เฉพาะใบล่าสุดครั้งเดียว (`formTap()`) · เลขอ้างอิงคำนวณจาก tool call เดิมเสมอ · ช่อง `Demo_Reference__c` ใน Salesforce ห้ามซ้ำ |
| คนนอกกดปุ่มนัดแทนไม่ได้ | ปุ่มนัดใช้ได้เฉพาะในกลุ่ม `LINE_SALES_GROUP_ID` ปุ่มยืนยันใช้ได้เฉพาะลูกค้าเจ้าของคำขอ (`handleBookingAction()`) · บอทออกจากกลุ่มอื่นที่ถูกเชิญเอง |
| Salesforce ใช้สิทธิ์น้อยที่สุด | login ด้วย integration user ผ่าน OAuth client credentials · permission set สร้างและแก้ Lead ได้ ลบไม่ได้ และเปิด object อื่นไม่ได้ |
| Salesforce ล่ม ลูกค้าไม่ได้ข้อมูลผิด | บันทึกไม่สำเร็จ AI ไม่ให้เลขอ้างอิงและให้อีเมลแทน พร้อม log คำขอเต็มไว้กรอกมือ · นัดวันแล้ว Salesforce ไม่รับ บอทไม่แจ้งลูกค้าและบอกเหตุผลในกลุ่ม |
| ไม่เปลืองโควตา LINE | reply token เก็บใน Redis จึงตอบด้วย reply ที่ไม่เสียโควตาได้แม้ตอบจากคนละ function · การ์ดที่ tool ขอแนบไปกับคำตอบเดียวกัน (`takeAttachments()`) · push มี `X-Line-Retry-Key` ส่งซ้ำไม่ได้ |

## เริ่มใช้: ใส่ใน agent ของคุณ

ต้องใช้ Node.js 24 และโปรเจกต์ eve (`npx eve@latest init my-agent`) เพิ่ม extension ได้ด้วยคำสั่งเดียว:

```bash
eve add https://cdn.jsdelivr.net/npm/@mintelligence/eve-line-sales/r/line-sales.json
```

คำสั่งนี้ติดตั้งแพ็กเกจและเขียนไฟล์ `agent/extensions/sales.ts` ให้ ใส่ชื่อบริษัทและหัวข้อเดโมในไฟล์นั้น ตั้งค่า `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_CHANNEL_SECRET` จากนั้นตั้ง `defaultTools: false` ใน `agent/agent.ts` เพราะใครที่เพิ่มเพื่อนบัญชี LINE ก็คุยกับ agent ได้

หรือติดตั้งเอง:

```bash
npm install @mintelligence/eve-line-sales
```

แล้ว mount ด้วยไฟล์เดียว:

```ts
// agent/extensions/sales.ts
import sales from "@mintelligence/eve-line-sales";

export default sales({
  company: { name: "Acme", contactEmail: "sales@acme.example", website: "https://acme.example" },
  demo: { topics: ["Product A", "Product B"] },
  salesforce: {                                  // ไม่ใส่ = เก็บคำขอเป็นไฟล์ในเครื่อง
    loginUrl: process.env.SALESFORCE_LOGIN_URL,
    clientId: process.env.SALESFORCE_CLIENT_ID,
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET,
  },
  salesGroupId: process.env.LINE_SALES_GROUP_ID, // ไม่ใส่ = ไม่แจ้งกลุ่มไหน
  redisUrl: process.env.REDIS_URL,               // ไม่ใส่ = เก็บ state ใน memory
  cards: {
    welcome: {
      type: "card",
      title: "Acme",
      children: [
        { type: "text", content: "สอบถามเรื่องสินค้าได้เลยครับ" },
        { type: "actions", children: [{ type: "button", id: "ask:demo", label: "ขอนัดเดโม" }] },
      ],
    },
  },
});
```

การ์ดของ extension เอง (ฟอร์มนัดเดโม การ์ดสรุป วันนัด และการ์ดในกลุ่มทีมขาย) มีทั้งภาษาไทยและอังกฤษอยู่แล้ว ลูกค้าได้ภาษาตามข้อความล่าสุดที่พิมพ์เป็นคำ บอทจำไว้แยกตาม LINE user ก่อนลูกค้าพิมพ์อะไรใช้ `language.customerDefault` (ค่าเริ่มต้น `"th"`) กลุ่มทีมขายใช้ `language.salesGroup` เสมอ (ค่าเริ่มต้น `"th"`) การ์ดสำเร็จรูปของคุณเองใส่ใน `cards` และใส่ฉบับภาษาอังกฤษสำหรับลูกค้าที่พิมพ์อังกฤษใน `cards.en` (ดู [Languages](packages/eve#languages) ใน `packages/eve`)

agent จะได้ช่องทาง `sales__line` (webhook ที่ `/eve/v1/line`), tool `sales__offer_demo_form`, `sales__show_demo_summary`, `sales__record_demo_request` และ instructions ขั้นตอนนัดเดโม extension บอกแค่ขั้นตอนการนัด ตัวตนและโมเดลของ agent ยังเป็นของคุณเอง ตั้ง `LINE_CHANNEL_ACCESS_TOKEN` และ `LINE_CHANNEL_SECRET` ใน environment ของ agent และปิดเครื่องมือที่ติดมากับ eve ด้วย `defaultTools: false` ใน `agent/agent.ts` เพราะใครที่เพิ่มเพื่อนบัญชีก็คุยกับบอทได้

[`examples/mintel-line-agent/line-sales.config.ts`](examples/mintel-line-agent/line-sales.config.ts) ใส่ค่าครบทุกตัว รวมการ์ดข้อมูลสำเร็จรูปและปุ่มลัดทั้งภาษาไทยและอังกฤษ และคำสั่ง `!` ส่วนคำอธิบายค่าทุกตัวอยู่ใน [`packages/eve`](packages/eve#settings)

ต้องใช้ eve 1.11 ขึ้นไป (ต่ำกว่า 2.0) และ Node.js 24

## ติดตั้งบอทตัวอย่าง

1. กดปุ่ม **Deploy with Vercel** แล้ว login Vercel
2. ในส่วน **Add Products → Storage** กด **Add** ที่ Upstash เพื่อสร้าง Redis (แบบฟรีได้) หรือเชื่อมกับของที่มีอยู่ ระบบตั้ง `REDIS_URL` ให้เอง ควรเลือก region เดียวกับ function (ค่าเริ่มต้นของ Vercel คือ Washington, D.C. `iad1`)
3. กรอก 3 ช่อง ([ดูว่าเอามาจากไหน](#ช่องที่ต้องกรอกตอน-deploy)) แล้วกด Deploy
4. LINE Developers Console → channel → แท็บ **Messaging API** → ตั้ง **Webhook URL** เป็น `https://<โดเมนของคุณ>/eve/v1/line` กด **Verify** แล้วเปิด **Use webhook** · ปิด **Auto-reply messages** และ **Greeting messages** ไม่อย่างนั้นข้อความอัตโนมัติของ LINE จะตอบแข่งกับบอท
5. (ไม่บังคับ) ให้นัดเดโมเข้า Salesforce: ทำตาม[ตั้งค่า Salesforce](#ตั้งค่า-salesforce)
6. (ไม่บังคับ) ให้แจ้งทีมขายในกลุ่ม LINE: ทำตาม[ตั้งค่ากลุ่ม LINE ทีมขาย](#ตั้งค่ากลุ่ม-line-ทีมขาย)
7. กด **Redeploy** หลังเพิ่มตัวแปร แล้วแอดบอทเป็นเพื่อนด้วย QR code ในแท็บ Messaging API และลองทัก

### ช่องที่ต้องกรอกตอน Deploy

| ช่อง | คืออะไร | เอามาจากไหน |
|---|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | token ส่งข้อความของ LINE channel | LINE Developers Console → channel → แท็บ Messaging API → **Channel access token (long-lived)** → Issue |
| `LINE_CHANNEL_SECRET` | ใช้ตรวจลายเซ็น webhook | LINE Developers Console → channel → แท็บ Basic settings → **Channel secret** |
| `AI_GATEWAY_API_KEY` | key ของ model ที่บอทใช้ตอบ ผ่าน Vercel AI Gateway (`examples/mintel-line-agent/agent/agent.ts`) ควรตั้งงบไว้ | Vercel → **AI Gateway** → API Keys → Create key แล้วตั้งที่ AI Gateway → Budgets |

ตั้งแต่ ก.ย. 2567 สร้าง Messaging API channel ใน LINE Developers Console ตรงๆ ไม่ได้แล้ว ต้องสร้าง LINE Official Account ใน [LINE Official Account Manager](https://manager.line.biz/) ก่อน แล้วเปิด Messaging API จากในนั้น

## ตั้งค่า Salesforce

ไม่ตั้ง บอทยังรับนัดได้ แต่คำขอเก็บเป็นไฟล์ (`.data/demo-requests.jsonl` ในเครื่อง หรือ `/tmp` และ log บน Vercel) ทุกอย่างที่ org ต้องมีอยู่ใน `salesforce/` (Salesforce DX project) ทำครั้งเดียวโดย admin ของ org:

1. **สร้าง integration user** Setup → Users → New User · license *Salesforce Integration* · profile *Minimum Access - API Only Integrations* แล้วเพิ่ม permission set license *Salesforce API Integration* ห้ามใช้ admin
2. **Deploy**
   ```bash
   cd salesforce
   SF_RUN_AS_USERNAME=<integration username> sf project deploy start --source-dir force-app -o <org>
   sf org assign permset -n M_Intel_LINE_Agent_Integration -b <integration username> -o <org>
   ```
3. **ให้ทีมขายเห็นข้อมูลนัด** assign `M Intel LINE Agent - Sales` ให้ทีมขาย และเพิ่มช่อง Demo ทั้ง 4 ช่องใน Lead page layout
4. **คัดลอก credential** Setup → External Client App Manager → M Intel LINE Agent → Settings → OAuth Settings → *Consumer Key and Secret* ได้ `SALESFORCE_CLIENT_ID` และ `SALESFORCE_CLIENT_SECRET` ส่วน `SALESFORCE_LOGIN_URL` คือ My Domain URL ของ org
5. **เช็คการแจก Lead** ถ้าไม่มี Lead assignment rule ที่ active ทุก Lead จะค้างอยู่กับ integration user · ถ้า Lead Source เป็น restricted picklist ให้เพิ่มค่า `LINE` หรือตั้ง `SALESFORCE_LEAD_SOURCE`
6. **ให้บอทแก้ Lead ที่แจกให้เซลแล้วได้** ถ้า Lead sharing เป็น *Private* หรือ *Public Read Only* ให้ใส่ integration user ในกลุ่ม แล้วสร้าง criteria-based sharing rule: Lead Source = `LINE` แชร์ให้กลุ่มนั้นแบบ *Read/Write* ถ้าไม่ทำ ตอนนัดวันในกลุ่ม LINE จะขึ้นว่า Salesforce ไม่รับ

| ช่องใน Lead | มาจากไหน |
|---|---|
| First Name, Last Name, Company, Email, Phone | ข้อมูลที่ลูกค้าให้ |
| Lead Source | `LINE` หรือ `SALESFORCE_LEAD_SOURCE` |
| Demo Reference | เลขอ้างอิงที่ลูกค้าได้ ห้ามซ้ำ |
| Demo Preferred Date | วันที่ลูกค้าสะดวก อัปเดตเมื่อขอเลื่อน |
| Demo Status | `Requested` → `Scheduled` → `Confirmed` หรือ `Reschedule Requested` |
| Demo Date | วันเวลาที่ทีมขายนัดในกลุ่ม LINE |
| Description | เลขอ้างอิง เรื่องที่สนใจ วันเวลาที่สะดวก หมายเหตุ ชื่อและ ID ใน LINE |

ถ้า log ขึ้น `client credentials flow not enabled` แปลว่าเปิด flow นี้ไว้ที่เดียว ต้องเปิดทั้ง OAuth Settings และ OAuth Policies · `no client credentials user enabled` แปลว่ายังไม่ได้ตั้ง Run As user

## ตั้งค่ากลุ่ม LINE ทีมขาย

1. LINE Developers Console → แท็บ Messaging API → **Allow bot to join group chats** → Edit (เปิด LINE Official Account Manager) → ให้รับคำเชิญเข้ากลุ่มและแชตกลุ่ม
2. แอดบอทเป็นเพื่อน แล้วเชิญเข้ากลุ่มทีมขาย บอทจะตอบ group ID ในกลุ่ม
3. ตั้ง `LINE_SALES_GROUP_ID` เป็น ID นั้นใน Vercel แล้ว **Redeploy**

ตั้งแล้ว บอทจะออกจากกลุ่มอื่นที่ถูกเชิญเอง เพราะบอทตอบลูกค้าแบบตัวต่อตัวเท่านั้น · ข้อมูลติดต่อลูกค้าขึ้นในกลุ่มนี้ จึงควรมีแต่ทีมขาย

## บอทตัวอย่าง

### Environment variables

ดูคำอธิบายครบทุกตัวใน [`.env.example`](examples/mintel-line-agent/.env.example) · **ห้าม commit `.env.local` หรือค่าจริงลง repo**

| ตัวแปร | จำเป็น | ใช้ทำอะไร |
|---|---|---|
| `LINE_CHANNEL_ACCESS_TOKEN` | ✓ | ส่งข้อความ LINE |
| `LINE_CHANNEL_SECRET` | ✓ | ตรวจลายเซ็น webhook |
| `AI_GATEWAY_API_KEY` | ✓ | model ที่บอทใช้ตอบ ผ่าน AI Gateway (บน Vercel ใช้ OIDC แทนได้ แต่ไม่มีงบจำกัดของตัวเอง) |
| `AI_MODEL` | | id แบบ `provider/model` ที่มีใน AI Gateway (ค่าเริ่มต้น `anthropic/claude-sonnet-5`) |
| `REDIS_URL` | ✓ บน Vercel | reply token, สถานะแชต และการนัด ถ้าไม่มี ระบบใช้หน่วยความจำชั่วคราว ข้อมูลหายทุกครั้งที่ function เริ่มใหม่ และคำตอบกลายเป็น push |
| `SALESFORCE_LOGIN_URL`, `SALESFORCE_CLIENT_ID`, `SALESFORCE_CLIENT_SECRET` | สำหรับ Salesforce | ต้องครบ 3 ตัว ถ้าไม่ครบ คำขอนัดเก็บเป็นไฟล์แทน |
| `SALESFORCE_LEAD_SOURCE` | | ค่า Lead Source ของ Lead (ค่าเริ่มต้น `LINE`) |
| `LINE_SALES_GROUP_ID` | สำหรับกลุ่มทีมขาย | group ID ของกลุ่มทีมขาย ถ้าไม่ตั้ง คำขอยังบันทึกได้ แต่ไม่แจ้งกลุ่ม |
| `LINE_BOT_USER_ID` | | user ID ของบอท ปกติระบบหาเองจาก LINE |
| `DEMO_REQUESTS_FILE` | | ไฟล์เก็บคำขอนัดเมื่อไม่ได้ตั้ง Salesforce |

แก้ตัวแปรใน Vercel แล้วต้อง **Redeploy** ถึงจะมีผล

### ค่าใช้จ่าย

**LINE:** ตอบด้วย reply ไม่เสียโควตา ส่วน push นับโควตารายเดือนของแพ็กเกจ LINE OA บอทนี้ push ใน 4 กรณี: คำตอบแรกของแชตใหม่ (การ์ดต้อนรับใช้ reply ไปแล้ว), การ์ดคำขอใหม่เข้ากลุ่ม, คำตอบของลูกค้าเข้ากลุ่ม และวันนัดถึงลูกค้า **push เข้ากลุ่มนับตามจำนวนสมาชิก** กลุ่ม 10 คน นัด 1 ครั้งที่ลูกค้ายืนยันใช้ประมาณ 21 ข้อความ ดูโควตาที่เหลือได้ใน LINE Official Account Manager

**AI model:** คิดตามจำนวน token ผ่าน [AI Gateway](https://vercel.com/docs/ai-gateway/pricing) ตามราคาของ provider **ยังไม่ได้วัดจากการใช้งานจริง** ตั้ง budget ของ key ไว้เป็นเพดานค่าใช้จ่าย คำสั่ง ! ปุ่มการ์ดสำเร็จรูป และการ์ดนัดทีละขั้นไม่เรียก model

**บริการอื่น:** Vercel แพ็กเกจ Hobby ใช้ทดลองได้ แต่ใช้เชิงพาณิชย์ต้องเป็น Pro ขึ้นไป · Upstash Redis มีแพ็กเกจฟรีสำหรับทดลอง ดูราคาและขีดจำกัดล่าสุดที่เว็บผู้ให้บริการ

### คำสั่งโชว์ฟีเจอร์

| กลุ่ม | คำสั่ง |
|---|---|
| การ์ด | `!card` `!buttons` `!table_card` |
| ปฏิทินและปุ่มลัด | `!date_picker` `!time_picker` `!datetime_picker` `!quickreply` |
| ข้อความ LINE แบบต่างๆ | `!flex` `!template` `!confirm` `!carousel` `!image_carousel` `!sticker` `!image` `!location` |
| คำตอบและอื่นๆ | `!markdown` `!table` `!wide_table` `!code` `!blockquote` `!long` `!emoji` `!sender` `!quote` `!loading` |

ตัวอย่างทั้งหมดเป็นภาษาอังกฤษไม่ว่าลูกค้าพิมพ์ภาษาอะไร ปุ่มลัด จุดโหลด และปุ่มคัดลอก ใช้ได้เฉพาะในแอป LINE บนมือถือ

## พัฒนาต่อ

ต้องใช้ **Node.js 24**

```bash
npm install                                     # ทั้ง workspace
cp examples/mintel-line-agent/.env.example examples/mintel-line-agent/.env.local   # กรอกค่าจริง
npm run dev                                     # eve dev ที่ http://127.0.0.1:2000
cloudflared tunnel --url http://localhost:2000  # LINE เรียกได้เฉพาะ HTTPS (หรือ ngrok http 2000)
```

แล้วตั้ง Webhook URL ของ channel เป็น `https://<tunnel>/eve/v1/line`

| คำสั่ง | |
|---|---|
| `npm run dev` | เปิดบอทตัวอย่างในเครื่อง (build core ให้ก่อน) |
| `npm test` | unit test ของ `packages/core` และการ์ดของ extension ทั้งสองภาษา |
| `npm run typecheck` | ตรวจ type ทั้ง workspace |
| `npm run build` | build core, extension และบอทตัวอย่าง |
| `npm run probe` | ส่ง webhook ที่เซ็นแบบ LINE เข้าบอทในเครื่อง ไม่ต้องมีบัญชี LINE |
| `npm run deploy -w mintel-line-agent` | deploy บอทตัวอย่างขึ้น Vercel production (`eve deploy`) |
| `npm run leads -w mintel-line-agent` | ดูคำขอนัดที่เก็บเป็นไฟล์ในเครื่อง |

วิธีทดสอบทุกระดับอยู่ใน [TESTING.md](TESTING.md)

```
packages/
  core/                     @mintelligence/eve-line-sales-core · ไม่ผูก LINE หรือ eve · มี unit test
    src/dates.ts            วันที่แบบเวลากรุงเทพ ช่วงวันที่จองได้ และวันที่แบบไทย/อังกฤษ
    src/language.ts         ลูกค้าพิมพ์ภาษาอะไร และเลือกเนื้อหาภาษาอังกฤษพร้อมค่าสำรอง
    src/demo-details.ts     ข้อมูลคำขอนัดและการตรวจค่า
    src/salesforce.ts       login สร้าง Lead และอัปเดตช่อง Demo ผ่าน REST API
  eve/                      @mintelligence/eve-line-sales · extension ที่ mount ในบอท
    extension/extension.ts  config: บริษัท หัวข้อเดโม Salesforce กลุ่มทีมขาย Redis การ์ด
    extension/channels/line.ts   ช่องทาง LINE: การ์ดต้อนรับ ปุ่ม การเข้ากลุ่ม และแนบการ์ดไปกับคำตอบ
    extension/tools/        offer_demo_form · show_demo_summary · record_demo_request
    extension/instructions/ ขั้นตอนนัดเดโม และวิธีตอบสติกเกอร์/รูป
    extension/lib/          adapter + state, การ์ดนัดเดโมและกลุ่มทีมขาย, ข้อความไทย/อังกฤษ, ภาษาของลูกค้าแต่ละคน, คำสั่ง !
    test/                   การ์ดทั้งสองภาษาและคำสั่ง ! โดยจำลอง LINE
examples/mintel-line-agent/ บอทของ M Intelligence = ปลายทางของปุ่ม Deploy
  line-sales.config.ts      ข้อมูลบริษัท การ์ดสำเร็จรูปและปุ่มลัดภาษาไทยและอังกฤษ และค่าจาก env
  agent/agent.ts            โมเดล (AI_MODEL ผ่าน AI Gateway) และ defaultTools: false
  agent/extensions/sales.ts mount extension ด้วย config ข้างบน
  agent/instructions/       ตัวตน กติกา ข้อมูลบริษัท บริการ และ use case
  scripts/                  probe-webhook.mjs, list-demo-requests.mjs
  .env.example              รายชื่อตัวแปรทั้งหมด
salesforce/                 metadata ของ org: External Client App, ช่องใน Lead, permission set
```

## ข้อจำกัด

- **ข้อมูลบริษัทเป็น snapshot** จากเว็บไซต์เมื่อ ก.ย. 2569 แก้ข้อมูลต้องแก้ทั้ง `examples/mintel-line-agent/agent/instructions/` และ `examples/mintel-line-agent/line-sales.config.ts` (ทั้งสองภาษา)
- **กลุ่มทีมขายได้กลุ่มเดียว** และ org ที่ Lead sharing เป็น Private ต้องตั้ง sharing rule ก่อนบอทจึงแก้ Lead ได้
- **คำตอบแรกของแชตใหม่เป็น push** เพราะการ์ดต้อนรับใช้ reply token ของข้อความแรกไปแล้ว
- **สองภาษา แยกด้วยตัวอักษร** การ์ดมีแค่ภาษาไทยและอังกฤษ ข้อความที่มีคำแต่ไม่มีอักษรไทยนับเป็นภาษาอังกฤษ ลูกค้าคนไทยที่พิมพ์อังกฤษทั้งข้อความจะได้การ์ดภาษาอังกฤษจนกว่าจะพิมพ์ไทยอีกครั้ง ยกเว้นข้อมูลติดต่อที่พิมพ์เป็นอังกฤษซึ่งยังคงภาษาไทยไว้ แต่เฉพาะข้อความที่มีอีเมลหรือเบอร์โทร ถ้ามีแค่ชื่อกับบริษัทจะนับเป็นภาษาอังกฤษ
- **เทสต์อัตโนมัติครอบคลุม `packages/core` และการ์ดของ extension** ช่องทาง LINE และ tools ทดสอบตาม [TESTING.md](TESTING.md) และยังไม่มีแจ้งเตือนเมื่อระบบมีปัญหา

## ร่วมพัฒนา

ยินดีรับ issue และ pull request ก่อนส่ง PR ให้รัน `npm run typecheck`, `npm test` และ `npm run build` ให้ผ่าน ถ้าเป็นการเปลี่ยนแปลงใหญ่ ให้เปิด issue คุยกันก่อน · ห้าม commit key หรือ `.env.local` · กติกาทั้งหมดอยู่ใน [CONTRIBUTING.md](CONTRIBUTING.md) และแจ้งช่องโหว่แบบส่วนตัวได้ตาม [SECURITY.md](SECURITY.md)

## ผู้ร่วมพัฒนา

- [Nattawut Tanthai](https://github.com/NattawutTanthai): ผู้เขียน LINE agent ตัวแรก
- ทีม M Intelligence

## สัญญาอนุญาต

เผยแพร่ภายใต้ [MIT License](LICENSE) © 2026 M Intelligence  
นำไปใช้ แก้ไข และใช้เชิงพาณิชย์ได้ โดยต้องคงข้อความลิขสิทธิ์และสัญญาอนุญาตไว้ในสำเนาทุกชุด ซอฟต์แวร์นี้ให้ "ตามสภาพ" ไม่มีการรับประกันใดๆ

---
