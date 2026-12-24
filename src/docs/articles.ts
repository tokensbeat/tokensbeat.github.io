/**
 * The docs' guides, each sentence in English with its Chinese.
 *
 * No guide names a model: `{gpt}`, `{claude}`, `{image}`… and the list of all of them are filled in from the public price
 * list when a page is built (./data.ts withModels; prerender.test.ts looks for any other name). No guide says a price
 * either: the price page has them. What a guide says about keys, payments and errors has to match the console and the
 * gateway: change them together.
 *
 * A link's href is an address of the old site: /docs/<slug>, /legal/<id> and the site's own pages are pages here, in the
 * reader's language, the account pages (/keys, /purchase…) the console's (./links.ts).
 *
 * Loaded by the pages that show it only (src/main.tsx imports this module before it hydrates a content page; the
 * prerender imports it directly), so the other pages' script does not carry the docs.
 */
import {
  CHAT_CURL,
  CHAT_NODE,
  CHAT_PYTHON,
  CLAUDE_CODE_BASH,
  CLAUDE_CODE_POWERSHELL,
  CLAUDE_CODE_SETTINGS,
  CODEX_CONFIG,
  IMAGE_CURL,
  IMAGE_EDIT_CURL,
  IMAGE_PYTHON,
  MESSAGES_CURL,
  MODELS_CURL,
  POWERSHELL,
  RESPONSES_CURL,
  RESPONSES_PYTHON,
  USAGE_CURL,
} from "@/content/examples";
import type { NamedModels } from "@/content/models";

export type DocText = { en: string; zh: string };
const l = (en: string, zh: string): DocText => ({ en, zh });
/** The same in both languages: a name, a code, an address. */
const same = (text: string): DocText => ({ en: text, zh: text });

export type DocBlock =
  | { type: "text" | "note"; text: DocText }
  | { type: "steps" | "list"; items: DocText[] }
  | { type: "code"; label: string; code: string }
  | { type: "table"; headings: DocText[]; rows: DocText[][] }
  | { type: "links"; items: { label: DocText; href: string }[] }
  /** Every model on the price list, maker by maker (./data.ts fills `makers`). */
  | { type: "models"; headings: DocText[]; makers: NamedModels["makers"] };
export interface DocSection {
  id: string;
  title: DocText;
  blocks: DocBlock[];
}
export interface DocArticle {
  slug: string;
  group: string;
  title: DocText;
  description: DocText;
  sections: DocSection[];
}

export const DOCS_UI = {
  title: l("Documentation", "使用文档"),
  search: l("Search documentation", "搜索文档"),
  noResults: l("No matching guide. Try “key”, “Codex”, “pictures” or “balance”.", "没有找到相关指南，试试“密钥”“Codex”“图片”或“余额”。"),
  navigation: l("Browse guides", "浏览指南"),
  onThisPage: l("On this page", "本页内容"),
  previous: l("Previous", "上一篇"),
  next: l("Next", "下一篇"),
};
export const DOC_GROUPS = [
  { id: "start", title: l("Get started", "快速开始") },
  { id: "cli", title: l("Coding tools", "编程工具") },
  { id: "agent", title: same("Aha") },
  { id: "api", title: l("API guides", "API 接入") },
  { id: "help", title: l("Help", "帮助") },
];

const BASH_KEY = "export TOKENSBEAT_API_KEY='YOUR_TOKENSBEAT_API_KEY'";
const POWERSHELL_KEY = "$env:TOKENSBEAT_API_KEY = 'YOUR_TOKENSBEAT_API_KEY'";
const KEY_LINKS: DocBlock = {
  type: "links",
  items: [
    { label: l("Open Access keys", "打开“访问密钥”"), href: "/keys" },
    { label: l("See your requests", "查看请求记录"), href: "/usage" },
  ],
};

export const DOC_ARTICLES: DocArticle[] = [
  {
    slug: "quickstart",
    group: "start",
    title: l("Quickstart", "快速开始"),
    description: l("From sign-up to the first answer in a few minutes.", "几分钟内完成注册、充值，拿到第一个回答。"),
    sections: [
      {
        id: "connect",
        title: l("One address for your programs", "一个地址，接入你的程序"),
        blocks: [
          {
            type: "text",
            text: l(
              "With a TokensBeat key your own programs can use the same models as Aha. TokensBeat answers in the formats of OpenAI and of Anthropic, and every request is paid from your account’s balance.",
              "有了 TokensBeat 密钥，你自己的程序就能用上和 Aha 一样的模型。TokensBeat 支持 OpenAI 和 Anthropic 两种接口格式，每次请求都从账户余额里扣费。",
            ),
          },
          { type: "code", label: "Base URL", code: "https://api.tokensbeat.com/v1" },
        ],
      },
      {
        id: "prepare",
        title: l("Set up your account", "准备账户"),
        blocks: [
          {
            type: "steps",
            items: [
              l("Sign up at console.tokensbeat.com with your e-mail address, or with GitHub, Google or X.", "在 console.tokensbeat.com 用邮箱注册，或者用 GitHub、Google、X 账号登录。"),
              l(
                "Top up. Requests are refused while the balance is empty. If there is a credit for new accounts, the Welcome page says how to get it.",
                "充值。余额为零时，请求会被拒绝。如果新账户有赠送的额度，“欢迎”页面会说明怎么领取。",
              ),
              l("Open Access keys, choose New key and copy the key. It reaches every model your account can use.", "打开“访问密钥”，点“新建密钥”，然后复制密钥。你的账户能用的模型，它都能调用。"),
            ],
          },
          {
            type: "links",
            items: [
              { label: l("Sign in", "登录"), href: "/login" },
              { label: l("Top up", "充值"), href: "/purchase" },
              { label: l("Open Access keys", "打开“访问密钥”"), href: "/keys" },
            ],
          },
        ],
      },
      {
        id: "first-request",
        title: l("Send a request", "发送第一个请求"),
        blocks: [
          {
            type: "text",
            text: l(
              "In a Bash terminal, put your key into the first line, then run both. Keep the key on your server or your own computer, never in a web page.",
              "在 Bash 终端里，把第一行里的 YOUR_TOKENSBEAT_API_KEY 换成你的密钥，然后依次运行下面两段。密钥只放在服务器或自己的电脑上，不要放进网页。",
            ),
          },
          { type: "code", label: "Bash", code: BASH_KEY },
          { type: "code", label: "cURL", code: CHAT_CURL },
          {
            type: "text",
            text: l(
              "The answer is in choices[0].message.content, and usage counts the tokens. In the console, Access keys › Requests lists the request with its cost.",
              "回答在 choices[0].message.content 里，usage 是用掉的 Token 数。在控制台的“访问密钥 › 请求记录”里，能看到这次请求和它的费用。",
            ),
          },
          {
            type: "links",
            items: [
              { label: l("Windows and WSL", "Windows 与 WSL"), href: "/docs/windows-wsl" },
              { label: l("Choose a model", "选择模型"), href: "/docs/models" },
            ],
          },
        ],
      },
      {
        id: "next",
        title: l("Where to go next", "下一步"),
        blocks: [
          {
            type: "list",
            items: [
              l("Code in your terminal: connect Codex or Claude Code with your key.", "在终端里编程：用你的密钥接入 Codex 或 Claude Code。"),
              l("Build a program: call the API directly, or use the OpenAI SDK for Python and JavaScript.", "开发程序：直接调用 API，或者用 Python、JavaScript 的 OpenAI SDK。"),
              l("Work without code: open Aha, TokensBeat’s assistant.", "不写代码：打开 TokensBeat 的助手 Aha。"),
            ],
          },
          {
            type: "links",
            items: [
              { label: same("Codex"), href: "/docs/codex" },
              { label: same("Claude Code"), href: "/docs/claude-code" },
              { label: same("Aha"), href: "/docs/agent" },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "account",
    group: "start",
    title: l("Account and sign-in", "账户与登录"),
    description: l("Sign in, find your way around the console and manage your profile.", "登录、熟悉控制台、管理个人资料。"),
    sections: [
      {
        id: "sign-in",
        title: l("Sign in", "登录"),
        blocks: [
          {
            type: "text",
            text: l(
              "Sign in with your e-mail address, or with GitHub, Google or X. Clerk, a sign-in service, checks who you are. The same account works in the console, in Aha and in Aha Work.",
              "可以用邮箱登录，也可以用 GitHub、Google 或 X 账号登录。身份验证由登录服务 Clerk 完成。控制台、Aha 和 Aha Work 用的是同一个账户。",
            ),
          },
          {
            type: "list",
            items: [
              l("Your e-mail address has to be confirmed before the console opens.", "邮箱确认之后，才能进入控制台。"),
              l("One browser holds one account at a time. Signing in to another account changes it in every tab.", "一个浏览器同时只能登录一个账户。换登另一个账户，所有标签页都会一起换。"),
            ],
          },
        ],
      },
      {
        id: "console",
        title: l("The console", "控制台"),
        blocks: [
          {
            type: "table",
            headings: [l("Page", "页面"), l("What it is for", "用途")],
            rows: [
              [l("Dashboard", "仪表盘"), l("What you used and what it cost, by day, model and key", "按日期、模型和密钥查看用量和费用")],
              [l("Access keys", "访问密钥"), l("Make and limit keys, read every request, set up your tools", "新建和限制密钥、查看每次请求、接入工具")],
              [l("Models", "模型"), l("Every model with its price, its status and its details", "每个模型的价格、状态和详情")],
              [l("Top up, Orders, Invoices", "充值、订单、发票"), l("Pay, follow your payments, get an invoice", "付款、查看支付进度、开发票")],
              [l("Gift cards", "礼品卡"), l("Send a card, redeem a code", "送出礼品卡、兑换代码")],
              [l("Support", "工单支持"), l("Open a ticket and read the answers", "提交工单、查看回复")],
              [l("Profile", "资料"), l("Your username, your picture and your sign-in", "用户名、头像和登录方式")],
            ],
          },
          { type: "text", text: l("Your balance stands at the foot of the navigation.", "余额显示在导航栏底部。") },
        ],
      },
      {
        id: "profile",
        title: l("Profile", "个人资料"),
        blocks: [
          {
            type: "text",
            text: l(
              "Under Profile you change your username and your picture. Manage account opens the settings of your e-mail address and your password. You can also delete your account there; what is left of your balance ends with it, except where the law gives you a right to a refund.",
              "在“资料”里可以修改用户名和头像，点“管理账户”可以修改邮箱和密码。删除账户也在这里：除非法律规定你有权退款，剩余的余额会随账户一起失效。",
            ),
          },
          {
            type: "links",
            items: [
              { label: l("Open Profile", "打开“资料”"), href: "/profile" },
              { label: l("Terms of Service", "服务条款"), href: "/legal/terms" },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "api-keys",
    group: "start",
    title: l("API keys", "API 密钥"),
    description: l("Make a key for each app and set limits for it.", "为每个应用建一把密钥，并设好限制。"),
    sections: [
      {
        id: "create",
        title: l("Make a key", "新建密钥"),
        blocks: [
          {
            type: "steps",
            items: [
              l("In the console, open Access keys and choose New key.", "在控制台打开“访问密钥”，点“新建密钥”。"),
              l("Give it a name you will recognise, such as the app or the computer that uses it.", "起一个认得出来的名字，比如使用它的应用或电脑。"),
              l("Under Advanced you can set limits: for spending, for its end date and for IP addresses.", "在“高级设置”里可以设限制：花费、到期日和 IP 地址。"),
              l("Create the key and copy it. You can copy it again from the key’s own page.", "创建并复制密钥。以后在这把密钥自己的页面里还能再复制。"),
            ],
          },
          {
            type: "text",
            text: l(
              "Every key reaches every model your account can use. You name the model in each request; there is nothing else to choose.",
              "你的账户能用的模型，每把密钥都能调用。在请求里写明模型就行，不用再选别的。",
            ),
          },
          KEY_LINKS,
        ],
      },
      {
        id: "settings",
        title: l("Limits", "限制"),
        blocks: [
          {
            type: "table",
            headings: [l("Setting", "设置"), l("What it does", "作用")],
            rows: [
              [l("Quota limit", "额度上限"), l("The most the key may spend in all", "这把密钥总共最多能花多少")],
              [l("Spending caps", "消费上限"), l("The most it may spend in 5 hours, a day, 7 days or 30 days", "5 小时、1 天、7 天或 30 天内最多能花多少")],
              [l("Expiration", "有效期"), l("The day the key stops working", "密钥从哪天起失效")],
              [l("IP restriction", "IP 限制"), l("The addresses that may use the key, or may not", "允许或禁止使用这把密钥的地址")],
              [l("Turn off", "停用"), l("Stops the key without deleting it", "停用密钥，但不删除")],
            ],
          },
          {
            type: "note",
            text: l(
              "A new key has no limit until you set one. A limit holds spending back; it adds no money. All keys draw on your account’s balance.",
              "新密钥没有限制，除非你自己设置。限制只是控制花费，不会增加余额。所有密钥都从账户余额里扣费。",
            ),
          },
          {
            type: "links",
            items: [{ label: l("The errors a limit gives", "超出限制时返回的错误"), href: "/docs/errors#codes" }],
          },
        ],
      },
      {
        id: "authentication",
        title: l("Send the key", "在请求里带上密钥"),
        blocks: [
          { type: "code", label: "HTTP header", code: "Authorization: Bearer YOUR_TOKENSBEAT_API_KEY" },
          {
            type: "text",
            text: l(
              "The headers x-api-key and x-goog-api-key work too, because some tools use them. Never put a key into the address: such requests are refused with 400.",
              "有些工具会用 x-api-key 或 x-goog-api-key 请求头，这两种也支持。不要把密钥写在网址里，这样的请求会返回 400。",
            ),
          },
        ],
      },
      {
        id: "use-key",
        title: l("Set up your tools", "接入你的工具"),
        blocks: [
          {
            type: "text",
            text: l(
              "Each key has a page of its own. Its Setup tab holds the steps for Claude Code, Codex, OpenCode and chat apps, with the key already in them. Check it works sends one short request with the key; it is billed like any other.",
              "每把密钥都有自己的页面。“接入”标签页里有 Claude Code、Codex、OpenCode 和聊天应用的设置步骤，密钥已经填好。“检查是否可用”会用这把密钥发一次简短的请求，和其他请求一样计费。",
            ),
          },
        ],
      },
      {
        id: "security",
        title: l("Keep keys safe", "保管好密钥"),
        blocks: [
          {
            type: "list",
            items: [
              l("Use a key of its own for each app or computer. Then you can turn one off without touching the others.", "每个应用或每台电脑各用一把密钥，停用其中一把不影响别的。"),
              l("Set a spending cap on a key you share or try things out with.", "分享给别人的、拿来试验的密钥，先设好消费上限。"),
              l("If somebody else has seen a key, use Rotate on its page. It gives the key a new secret, and the old one stops working at once.", "密钥被别人看到了，就在它的页面点“轮换”：密钥会换成新的内容，旧的立即失效。"),
              l("Keep keys out of public code, pictures of your screen and web pages.", "不要让密钥出现在公开的代码、截图或网页里。"),
              l("Apps don’t make keys on their own. Only when you sign up in Aha and leave the box for it ticked does Aha make your first one.", "应用不会自己创建密钥。只有在 Aha 里注册、并且保留勾选的那一项时，Aha 才会为你创建第一把。"),
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "models",
    group: "start",
    title: l("Models and pricing", "模型与价格"),
    description: l("Which models there are, where to send which request, and what it costs.", "有哪些模型、哪种请求发到哪个地址，以及怎样计费。"),
    sections: [
      {
        id: "groups",
        title: l("The models", "有哪些模型"),
        blocks: [
          {
            type: "text",
            text: l(
              "These models are on the public price list. In a request, write the name exactly as it stands here.",
              "公开价格表上有下面这些模型。在请求里，模型名要和这里写的完全一样。",
            ),
          },
          { type: "models", headings: [l("Made by", "开发公司"), l("Name in a request", "请求里的模型名")], makers: [] },
          {
            type: "note",
            text: l(
              "Models come and go. The list your own key returns is the one that counts.",
              "模型会有增减，以你自己的密钥查到的列表为准。",
            ),
          },
        ],
      },
      {
        id: "discovery",
        title: l("Ask which models your key can call", "查询密钥能用哪些模型"),
        blocks: [
          { type: "code", label: "cURL", code: MODELS_CURL },
          { type: "text", text: l("Take an id from data and use it as the model in your requests.", "从 data 里取一个 id，填进请求的 model。") },
        ],
      },
      {
        id: "endpoints",
        title: l("Where to send a request", "请求发到哪个地址"),
        blocks: [
          {
            type: "table",
            headings: [l("For", "用途"), l("Address", "地址")],
            rows: [
              [l("Text", "文字"), l("/v1/chat/completions, /v1/responses or /v1/messages", "/v1/chat/completions、/v1/responses 或 /v1/messages")],
              [l("Pictures", "图片"), l("/v1/images/generations and /v1/images/edits", "/v1/images/generations 和 /v1/images/edits")],
              [l("Film", "视频"), l("POST /v1/videos, then GET /v1/videos/{id}", "先 POST /v1/videos，再 GET /v1/videos/{id}")],
              [l("Text to speech", "朗读"), same("/v1/audio/speech")],
              [l("Speech to text", "语音转文字"), same("/v1/audio/transcriptions")],
              [l("Live conversation", "实时语音"), same("/v1/realtime?model=…")],
              [l("Embeddings", "向量"), same("/v1/embeddings")],
            ],
          },
        ],
      },
      {
        id: "prices",
        title: l("What it costs", "怎样计费"),
        blocks: [
          {
            type: "text",
            text: l(
              "Text models are paid for what they read and what they write, counted in tokens. A token is a small piece of text, about a short word or a Chinese character. Pictures are paid by the piece and film by the second or by the clip.",
              "文字模型按读了多少、写了多少来收费，单位是 Token。一个 Token 是一小段文字，大约一个英文短词或一个汉字。图片按张算，视频按秒或按条算。",
            ),
          },
          {
            type: "text",
            text: l(
              "Some requests go to the maker’s own service, others through trusted third parties. The price page shows every price to everybody.",
              "请求有的转交给开发公司自己的服务，有的经由受信任的第三方转交。价格页对所有人公开全部价格。",
            ),
          },
          {
            type: "links",
            items: [
              { label: l("All prices", "全部价格"), href: "/pricing" },
              { label: l("Models in the console", "控制台里的模型页"), href: "/plaza/models" },
              { label: l("How a charge is worked out", "费用怎么算"), href: "/docs/usage#calculation" },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "billing",
    group: "start",
    title: l("Balance and payments", "余额与支付"),
    description: l("Top up, follow your orders, get invoices and redeem codes.", "充值、查看订单、开发票、兑换代码。"),
    sections: [
      {
        id: "credits",
        title: l("You pay in advance", "先充值，再使用"),
        blocks: [
          {
            type: "text",
            text: l(
              "Every use takes its price from your balance when it ends, whether it came from Aha, Aha Work or your own key. When the balance is used up, new requests are refused with 403 INSUFFICIENT_BALANCE until you top up again.",
              "不管是 Aha、Aha Work，还是你自己的密钥，每次用完就从余额里扣费。余额用完后，新的请求会返回 403 INSUFFICIENT_BALANCE，充了值再继续。",
            ),
          },
          {
            type: "text",
            text: l(
              "A request that has begun runs to its end and is charged in full. A long one can take the balance a little below zero.",
              "已经开始的请求会跑完，并按实际用量扣费。请求很长时，余额可能会略低于零。",
            ),
          },
        ],
      },
      {
        id: "top-up",
        title: l("Top up", "充值"),
        blocks: [
          {
            type: "steps",
            items: [
              l("Open Top up in the console.", "在控制台打开“充值”。"),
              l("Choose an amount and how you want to pay. If there is a fee, you see it before you pay.", "选择金额和支付方式。如果有手续费，付款前会先告诉你。"),
              l("Pay. The money is on your balance as soon as the payment is confirmed.", "付款。支付确认后，余额立即到账。"),
            ],
          },
          {
            type: "table",
            headings: [l("Method", "支付方式"), l("From", "最低金额")],
            rows: [
              [l("Card or Link", "银行卡或 Link"), same("$5")],
              [l("USDT or USDC", "USDT 或 USDC"), same("$15")],
            ],
          },
          {
            type: "note",
            text: l(
              "Send stablecoins on the network you chose at checkout, and exactly the amount shown. Money sent on another network can’t be credited by itself.",
              "用稳定币付款时，请走结算时选的网络，并转出页面上显示的准确金额。走别的网络转的钱无法自动到账。",
            ),
          },
          { type: "links", items: [{ label: l("Top up", "充值"), href: "/purchase" }] },
        ],
      },
      {
        id: "orders",
        title: l("Orders and invoices", "订单与发票"),
        blocks: [
          {
            type: "list",
            items: [
              l("Orders lists every payment with its amount and its state.", "“订单”里有每笔付款的金额和状态。"),
              l("An order that isn’t paid ends after 30 minutes. Up to three can be open at a time.", "没有付款的订单 30 分钟后失效，最多同时保留三个。"),
              l(
                "If you paid and the order ended before the payment was confirmed, the money still arrives once it is. Look at Orders before you pay again.",
                "如果已经付款，但订单在确认之前失效了，确认后仍然会到账。再次付款之前，请先看一下“订单”。",
              ),
              l("Under Invoices you get an invoice for every completed order, once you have entered your billing details.", "填好开票信息后，可以在“发票”里为每笔完成的订单开发票。"),
            ],
          },
          { type: "links", items: [{ label: l("Open Orders", "打开“订单”"), href: "/orders" }] },
        ],
      },
      {
        id: "refunds",
        title: l("Refunds", "退款"),
        blocks: [
          {
            type: "text",
            text: l(
              "There is no button for a refund. Open a ticket with the order number. The Terms of Service say when money goes back.",
              "退款没有自助按钮，请提交工单并写明订单号。什么情况可以退款，见服务条款。",
            ),
          },
          { type: "links", items: [{ label: l("Terms of Service", "服务条款"), href: "/legal/terms" }] },
        ],
      },
      {
        id: "redeem",
        title: l("Gift cards and codes", "礼品卡与兑换码"),
        blocks: [
          {
            type: "text",
            text: l(
              "Under Gift cards › Redeem you enter a code, and its amount goes to your balance at once. A code works once. You can also make a card from your own balance and send it to somebody.",
              "在“礼品卡 › 兑换”里输入代码，金额立即进入余额。每个代码只能用一次。也可以用自己的余额做一张礼品卡送给别人。",
            ),
          },
          { type: "links", items: [{ label: l("Redeem a code", "兑换代码"), href: "/redeem" }] },
        ],
      },
    ],
  },
  {
    slug: "usage",
    group: "start",
    title: l("Usage and spending", "用量与花费"),
    description: l("See every request, understand a charge and read your spending from a program.", "查看每次请求、看懂每笔费用，并用程序查询花费。"),
    sections: [
      {
        id: "usage-page",
        title: l("Every request", "每一次请求"),
        blocks: [
          {
            type: "text",
            text: l(
              "In the console, Access keys › Requests lists every request with its key, its model, its tokens and its cost. You can narrow it down by key, model and date, look at the failed ones under Error requests, and take the list with you as a CSV file. The Dashboard adds it all up.",
              "在控制台的“访问密钥 › 请求记录”里，每次请求都列出密钥、模型、Token 数和费用。可以按密钥、模型和日期筛选，在“错误请求”里查看失败的请求，也能导出 CSV 文件。“仪表盘”里有汇总。",
            ),
          },
          {
            type: "links",
            items: [
              { label: l("See your requests", "查看请求记录"), href: "/usage" },
              { label: l("Open the Dashboard", "打开“仪表盘”"), href: "/dashboard" },
            ],
          },
        ],
      },
      {
        id: "calculation",
        title: l("How a charge is worked out", "费用怎么算"),
        blocks: [
          {
            type: "code",
            label: "USD",
            code: "cost = ( uncached input tokens × input price\n       + cached input tokens   × cache read price\n       + cache write tokens    × cache write price\n       + output tokens         × output price ) / 1,000,000",
          },
          {
            type: "list",
            items: [
              l(
                "The price page has the prices for input and output per million tokens, the console’s Models page those for the cache as well. Nothing is added to them.",
                "价格页上有每 100 万 Token 的输入和输出价格，控制台的“模型”页里还有缓存的价格。不会再加别的。",
              ),
              l("What a request cost in the end stands in the console, under Access keys › Requests.", "每次请求最后花了多少，在控制台的“访问密钥 › 请求记录”里看。"),
              l(
                "Input a model has read shortly before can come from its cache, at a much lower price. In OpenAI’s format the count of input tokens includes the cached ones, in Anthropic’s it doesn’t.",
                "模型不久前读过的输入可以从缓存里读取，价格低得多。OpenAI 格式的输入 Token 数包含缓存的部分，Anthropic 格式的不包含。",
              ),
              l("Some models, Claude’s among them, charge for writing to the cache. For the others that line is zero.", "有些模型写入缓存也要收费，例如 Claude；其他模型不收这一项。"),
              l("What a model thinks before it answers counts as output.", "模型回答之前的思考，也算输出。"),
              l("If an answer is broken off, what was written until then is charged.", "回答中途断开时，已经写出来的部分照样计费。"),
              l("With some models a very long request costs more per token. The price table on the home page says from where.", "有些模型在请求特别长时单价更高，首页的价格表写明了从多少开始。"),
            ],
          },
          { type: "links", items: [{ label: l("All prices", "全部价格"), href: "/pricing" }] },
        ],
      },
      {
        id: "usage-api",
        title: l("Read your spending from a program", "用程序查询花费"),
        blocks: [
          {
            type: "text",
            text: l(
              "GET /v1/usage answers for the key you send: what it used, by day and by model, and what is left. For a key with limits that is what its limits leave; for a key without, your account’s balance. days says how far back the daily figures go, from 1 to 90.",
              "GET /v1/usage 返回所用密钥的情况：每天、每个模型用了多少，还剩多少。密钥设了限制，剩余就按限制算；没设限制，就是账户余额。days 指定按日统计往回看多少天，1 到 90。",
            ),
          },
          { type: "code", label: "cURL", code: USAGE_CURL },
          { type: "text", text: l("The key usage page shows the same in the browser: paste a key and read it.", "也可以在浏览器里看：打开密钥用量页面，粘贴密钥即可。") },
          { type: "links", items: [{ label: l("Key usage page", "密钥用量页面"), href: "/key-usage" }] },
        ],
      },
    ],
  },
  {
    slug: "codex",
    group: "cli",
    title: l("Codex", "Codex"),
    description: l("Run Codex in your terminal with your TokensBeat key.", "用 TokensBeat 密钥在终端里运行 Codex。"),
    sections: [
      {
        id: "install",
        title: l("Install Codex", "安装 Codex"),
        blocks: [
          { type: "text", text: l("You need Node.js and npm, and a TokensBeat key.", "需要先装好 Node.js 和 npm，并准备一把 TokensBeat 密钥。") },
          { type: "code", label: "Terminal", code: "npm install -g @openai/codex@latest\ncodex --version" },
        ],
      },
      {
        id: "key",
        title: l("Set your key", "设置密钥"),
        blocks: [
          { type: "text", text: l("Do this in the terminal you will start Codex from.", "在准备启动 Codex 的终端里运行。") },
          { type: "code", label: "macOS / Linux / WSL · Bash", code: BASH_KEY },
          { type: "code", label: "Windows · PowerShell", code: POWERSHELL_KEY },
        ],
      },
      {
        id: "configuration",
        title: l("Tell Codex about TokensBeat", "让 Codex 使用 TokensBeat"),
        blocks: [
          {
            type: "text",
            text: l(
              "Put these lines into ~/.codex/config.toml (Windows: %USERPROFILE%\\.codex\\config.toml). If the file already has settings, keep a copy, let the first two lines take the place of its own model and model_provider, and keep them above every line in square brackets.",
              "把下面的内容写进 ~/.codex/config.toml（Windows：%USERPROFILE%\\.codex\\config.toml）。如果文件里已经有设置，先备份，用前两行替换原来的 model 和 model_provider，并让它们排在所有方括号行之前。",
            ),
          },
          { type: "code", label: "config.toml", code: CODEX_CONFIG },
          {
            type: "text",
            text: l(
              "The other GPT text models on the price list work the same way. The Setup tab of a key in the console holds the same file, ready made.",
              "价格表上的其他 GPT 文字模型也这样用。在控制台里，密钥的“接入”标签页有现成的同一份文件。",
            ),
          },
          { type: "links", items: [{ label: l("All models", "全部模型"), href: "/docs/models" }] },
        ],
      },
      {
        id: "launch",
        title: l("Start and check", "启动并检查"),
        blocks: [
          { type: "code", label: "Terminal", code: "codex" },
          {
            type: "text",
            text: l(
              "Ask something short. The request appears in the console under Access keys › Requests. After a change to the file, start Codex again.",
              "随便问一句。控制台的“访问密钥 › 请求记录”里会出现这次请求。改过配置文件之后，要重新启动 Codex。",
            ),
          },
          { type: "links", items: [{ label: l("Codex’s own list of settings", "Codex 官方的配置说明"), href: "https://learn.chatgpt.com/docs/config-file/config-reference" }] },
        ],
      },
    ],
  },
  {
    slug: "claude-code",
    group: "cli",
    title: l("Claude Code", "Claude Code"),
    description: l("Run Claude Code in your terminal with your TokensBeat key.", "用 TokensBeat 密钥在终端里运行 Claude Code。"),
    sections: [
      {
        id: "overview",
        title: l("Install Claude Code", "安装 Claude Code"),
        blocks: [
          {
            type: "text",
            text: l(
              "Claude Code speaks Anthropic’s format, and TokensBeat answers it. You need Node.js and npm, and a TokensBeat key.",
              "Claude Code 用的是 Anthropic 的接口格式，TokensBeat 支持这种格式。需要先装好 Node.js 和 npm，并准备一把 TokensBeat 密钥。",
            ),
          },
          { type: "code", label: "Terminal", code: "npm install -g @anthropic-ai/claude-code\nclaude --version" },
        ],
      },
      {
        id: "configure",
        title: l("Tell Claude Code about TokensBeat", "让 Claude Code 使用 TokensBeat"),
        blocks: [
          {
            type: "text",
            text: l(
              "Set these before you start it. The address has no /v1, because Claude Code adds it. The three model lines name models from the price list; without them Claude Code may ask for newer ones that aren’t on it.",
              "启动之前先设置这几项。地址后面不带 /v1，Claude Code 会自己加上。中间三行写的是价格表上的模型；不写的话，Claude Code 可能会请求表上没有的新模型。",
            ),
          },
          { type: "code", label: "macOS / Linux / WSL · Bash", code: CLAUDE_CODE_BASH },
          { type: "code", label: "Windows · PowerShell", code: CLAUDE_CODE_POWERSHELL },
          {
            type: "text",
            text: l(
              "To keep them for every start, put them into ~/.claude/settings.json (Windows: %USERPROFILE%\\.claude\\settings.json) instead.",
              "想让每次启动都生效，就改为写进 ~/.claude/settings.json（Windows：%USERPROFILE%\\.claude\\settings.json）。",
            ),
          },
          { type: "code", label: "settings.json", code: CLAUDE_CODE_SETTINGS },
        ],
      },
      {
        id: "verify",
        title: l("Start and check", "启动并检查"),
        blocks: [
          { type: "code", label: "Terminal", code: "claude" },
          {
            type: "text",
            text: l(
              "Ask something short. The request appears in the console under Access keys › Requests, with the model that answered. For another Claude model from the list, start it with claude --model and the model’s name.",
              "随便问一句。控制台的“访问密钥 › 请求记录”里会出现这次请求和回答它的模型。想用列表里的其他 Claude 模型，就用 claude --model 加上模型名来启动。",
            ),
          },
          { type: "links", items: [{ label: l("All models", "全部模型"), href: "/docs/models" }] },
        ],
      },
    ],
  },
  {
    slug: "windows-wsl",
    group: "cli",
    title: l("Windows and WSL", "Windows 与 WSL"),
    description: l("Send a request from PowerShell, and keep Windows and WSL apart.", "用 PowerShell 发请求，并分清 Windows 和 WSL 的环境。"),
    sections: [
      {
        id: "powershell",
        title: l("A first request in PowerShell", "用 PowerShell 发第一个请求"),
        blocks: [
          { type: "text", text: l("Put your key into the first line, then run it all.", "把第一行里的 YOUR_TOKENSBEAT_API_KEY 换成你的密钥，然后整段运行。") },
          { type: "code", label: "PowerShell", code: POWERSHELL },
          {
            type: "text",
            text: l(
              "What you set with $env: is gone when the window closes. To keep the key, add it as an environment variable of your user in Windows’ settings, then open a new terminal.",
              "用 $env: 设置的内容，关掉窗口就没了。想一直保留，请在 Windows 设置里把它添加为用户环境变量，再打开新的终端。",
            ),
          },
        ],
      },
      {
        id: "wsl",
        title: l("In WSL", "在 WSL 里"),
        blocks: [
          {
            type: "text",
            text: l(
              "WSL has its own programs, its own environment variables and its own home folder. If you work there, install Node.js, Codex or Claude Code there, set the key there, and change the settings files in the Linux home folder.",
              "WSL 有自己的程序、环境变量和用户目录。如果在 WSL 里工作，Node.js、Codex 或 Claude Code 都要装在 WSL 里，密钥也在那里设置，配置文件改 Linux 用户目录下的那一份。",
            ),
          },
          {
            type: "links",
            items: [
              { label: same("Codex"), href: "/docs/codex" },
              { label: same("Claude Code"), href: "/docs/claude-code" },
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "agent",
    group: "agent",
    title: same("Aha"),
    description: l("TokensBeat’s assistant: ask it, hand it work, and let bots do what comes back every day.", "TokensBeat 的助手：向它提问，把事情交给它，每天重复的事交给机器人。"),
    sections: [
      {
        id: "overview",
        title: l("What Aha does", "Aha 能做什么"),
        blocks: [
          {
            type: "text",
            text: l(
              "Ask Aha something, hand it a file, let it search the web, write a document or make a picture. It runs in your browser at aha.tokensbeat.com, and there is an app for Android phones.",
              "可以问 Aha 问题，把文件交给它，让它上网查、写文档、画图。打开 aha.tokensbeat.com 就能用，安卓手机上也有应用。",
            ),
          },
          { type: "links", items: [{ label: l("Open Aha", "打开 Aha"), href: "https://aha.tokensbeat.com" }] },
        ],
      },
      {
        id: "billing",
        title: l("Sign-in and payment", "登录与付费"),
        blocks: [
          {
            type: "list",
            items: [
              l("Sign in with your TokensBeat account. Aha draws on the same balance.", "用 TokensBeat 账户登录，Aha 用的是同一份余额。"),
              l(
                "Aha pays with one of your keys. When you sign up in Aha, you can let it make your first one. Later you choose the key under Advanced in the model menu, and make new ones in the console.",
                "Aha 用你的一把密钥付费。在 Aha 里注册时，可以让它创建第一把。以后在模型菜单的“高级”里选择用哪把，新的密钥在控制台里建。",
              ),
              l("Aha never shows your balance. The console does, and it lists what every request cost.", "Aha 不显示余额。余额和每次请求的费用，都在控制台里看。"),
            ],
          },
          KEY_LINKS,
        ],
      },
      {
        id: "chat",
        title: l("In a chat", "在对话里"),
        blocks: [
          {
            type: "list",
            items: [
              l("Choose the model at the text box. You can change it in the middle of a chat.", "在输入框旁选择模型，聊到一半也能换。"),
              l(
                "Set it to Ask, and Aha waits for your yes before it changes a file, runs a command or makes a picture or film you pay for. Set it to Auto, and it goes ahead.",
                "选“询问”，Aha 在改文件、运行命令、生成收费的图片或视频之前，都会先等你同意。选“自动”，它就直接做下去。",
              ),
              l("Attach up to 10 files of 25 MB each. Type @ for a file that is already in Aha.", "每条消息最多附 10 个文件，每个不超过 25 MB。已经在 Aha 里的文件，输入 @ 就能选。"),
              l("Aha searches the web and reads pages. For papers it asks OpenAlex, arXiv and Crossref.", "Aha 可以上网搜索、阅读网页；找论文时，它会查 OpenAlex、arXiv 和 Crossref。"),
              l("Every account has 500 MB for files, free of charge.", "每个账户有 500 MB 免费的文件空间。"),
            ],
          },
        ],
      },
      {
        id: "bots",
        title: l("Bots", "机器人"),
        blocks: [
          {
            type: "text",
            text: l(
              "Work that comes back every day can go to a bot. Tell it in one sentence what to do and when. It runs by itself, reports to you, and waits when it needs an answer. An account has room for eight.",
              "每天都要做的事，可以交给机器人。用一句话说清做什么、什么时候做，它就会按时去做，做完告诉你；需要你拿主意时，它会停下来等。一个账户可以有八个。",
            ),
          },
        ],
      },
      {
        id: "aha-work",
        title: same("Aha Work"),
        blocks: [
          {
            type: "text",
            text: l(
              "Aha Work is a Windows app for people who write software. Open a project, say what should change, and Aha reads the files, makes the change and runs the commands it needs. The project stays on your computer; what a model reads of it is sent to that model.",
              "Aha Work 是给写代码的人用的 Windows 应用。打开项目，说清楚要改什么，Aha 就会读文件、动手改，再运行需要的命令。项目留在你的电脑上，模型读到的内容会发给那个模型。",
            ),
          },
          {
            type: "text",
            text: l("It runs on Windows 10 and 11, 64-bit (x64). The installer is linked at the foot of this page.", "支持 64 位（x64）的 Windows 10 和 11。本页底部有安装包链接。"),
          },
        ],
      },
      {
        id: "android",
        title: l("The Android app", "安卓应用"),
        blocks: [
          {
            type: "text",
            text: l(
              "The app shows the same chats, files and bots as the browser. It isn’t in an app store: open the link at the foot of this page on your phone, download the file and allow Android to install it. It needs Android 11 or newer.",
              "应用里的对话、文件和机器人与浏览器里的一样。它不在应用商店里：用手机打开本页底部的链接，下载文件，并允许系统安装。需要 Android 11 或更高版本。",
            ),
          },
        ],
      },
    ],
  },
  {
    slug: "chat-completions",
    group: "api",
    title: l("Chat Completions and Messages", "Chat Completions 与 Messages"),
    description: l("Send a conversation and get the answer, in OpenAI’s format or in Anthropic’s.", "发送一段对话，拿到回答，用 OpenAI 或 Anthropic 的格式都行。"),
    sections: [
      {
        id: "request",
        title: l("In OpenAI’s format", "OpenAI 的格式"),
        blocks: [
          { type: "text", text: l("POST /v1/chat/completions takes a model and a list of messages. Every text model on the price list answers here.", "POST /v1/chat/completions 接收模型名和一组消息。价格表上的每个文字模型都能用。") },
          { type: "code", label: "cURL · chat/completions", code: CHAT_CURL },
          { type: "text", text: l("The answer is in choices[0].message.content.", "回答在 choices[0].message.content 里。") },
        ],
      },
      {
        id: "messages",
        title: l("In Anthropic’s format", "Anthropic 的格式"),
        blocks: [
          { type: "text", text: l("POST /v1/messages takes the same question in Anthropic’s format. Here max_tokens is required.", "同样的问题，也可以用 Anthropic 的格式发到 POST /v1/messages。这里必须写 max_tokens。") },
          { type: "code", label: "cURL · messages", code: MESSAGES_CURL },
          { type: "text", text: l("The answer is in content[0].text.", "回答在 content[0].text 里。") },
        ],
      },
      {
        id: "streaming",
        title: l("Get the answer as it is written", "边写边收"),
        blocks: [
          {
            type: "text",
            text: l(
              "Add these fields to a request to /v1/chat/completions. The text comes piece by piece in choices[].delta.content, and the last piece carries the usage.",
              "发到 /v1/chat/completions 的请求里加上这两个字段。文字会一段一段出现在 choices[].delta.content 里，最后一段带有 usage。",
            ),
          },
          { type: "code", label: "JSON", code: '{\n  "stream": true,\n  "stream_options": { "include_usage": true }\n}' },
          {
            type: "list",
            items: [
              l("Lines that begin with a colon only keep the connection open. Skip them.", "以冒号开头的行只是用来保持连接，跳过就行。"),
              l("The status 200 only says that the answer has begun. An error can still come later, as an event in the stream.", "状态码 200 只表示回答开始了。之后仍可能出错，错误会作为流里的一个事件返回。"),
            ],
          },
        ],
      },
      {
        id: "title",
        title: l("A title for the conversation", "生成对话标题"),
        blocks: [
          { type: "text", text: l("Add this field to the first request of a conversation, and the answer brings a short title with it, for example for your list of conversations. It works with every text model and costs nothing.", "在对话的首次请求中加上这个字段，响应中就会附带一个简短的标题，例如可显示在你的对话列表中。所有文本模型都支持，且不额外收费。") },
          { type: "code", label: "JSON", code: '{\n  "title": { "enabled": true }\n}' },
          {
            type: "table",
            headings: [l("Address", "接口地址"), l("In one piece", "完整返回时"), l("As it is written", "流式返回时")],
            rows: [
              [same("/v1/chat/completions"), same("choices[0].message.title"), l("choices[0].delta.title, in the piece with finish_reason", "choices[0].delta.title，位于带 finish_reason 的那一段")],
              [same("/v1/messages"), same("title"), l("delta.title in message_delta", "message_delta 中的 delta.title")],
              [same("/v1/responses"), same("title"), l("response.title in response.completed", "response.completed 中的 response.title")],
            ],
          },
          {
            type: "list",
            items: [
              l("When the answer is over, it waits up to 5 seconds for its title.", "回答结束后，最多再等 5 秒获取标题。"),
              l("An answer can come without a title, for example after a refusal or an error.", "响应可能不含标题，例如在拒绝或出错后。"),
            ],
          },
          { type: "note", text: l("The title is always written by DeepSeek V4.1 Flash on our inference server, whichever model answers. For it we send the first question of the conversation, at most 1,000 characters, and nothing else. This happens only when a request asks for a title.", "无论由哪个模型回答，标题始终由我们推理服务器上的 DeepSeek V4.1 Flash 生成。为此，我们只发送对话的第一个问题（最多 1,000 个字符），不发送其他内容。仅在请求要求生成标题时才会发送。") },
        ],
      },
    ],
  },
  {
    slug: "responses",
    group: "api",
    title: l("Responses", "Responses"),
    description: l("OpenAI’s newer format, the one Codex uses.", "OpenAI 较新的接口格式，Codex 用的就是它。"),
    sections: [
      {
        id: "request",
        title: l("Send a request", "发送请求"),
        blocks: [
          { type: "text", text: l("POST /v1/responses takes a model and an input. This example gets the answer as it is written.", "POST /v1/responses 接收模型名和输入。这个示例会边写边返回。") },
          { type: "code", label: "cURL", code: RESPONSES_CURL },
          { type: "text", text: l("A request here can ask for a title for the conversation, too.", "这里的请求也可以要求生成对话标题。") },
          { type: "links", items: [{ label: l("A title for the conversation", "生成对话标题"), href: "/docs/chat-completions" }] },
        ],
      },
      {
        id: "events",
        title: l("Read the events", "读取事件"),
        blocks: [
          {
            type: "list",
            items: [
              l("response.output_text.delta brings the next piece of the answer.", "response.output_text.delta 带来回答的下一段。"),
              l("response.completed ends it and carries the usage.", "response.completed 表示结束，并带有 usage。"),
              l("response.failed and error can come after the status 200, too.", "即使状态码是 200，之后也可能收到 response.failed 或 error。"),
            ],
          },
        ],
      },
      {
        id: "state",
        title: l("What isn’t kept", "哪些不会保存"),
        blocks: [
          {
            type: "text",
            text: l(
              "TokensBeat keeps no answers for you to fetch later. Send store: false and put the history you need into every request. WebSocket connections and background: true aren’t available.",
              "TokensBeat 不会替你保存回答供以后读取。请设置 store: false，并在每次请求里带上需要的历史内容。不支持 WebSocket 连接和 background: true。",
            ),
          },
        ],
      },
    ],
  },
  {
    slug: "images",
    group: "api",
    title: l("Pictures", "图片"),
    description: l("Make a picture from words, or change one you have.", "用文字生成图片，或者修改已有的图片。"),
    sections: [
      {
        id: "generate",
        title: l("Make a picture", "生成图片"),
        blocks: [
          { type: "code", label: "cURL · images/generations", code: IMAGE_CURL },
          {
            type: "note",
            text: l(
              "A picture usually takes 15 to 45 seconds, sometimes several minutes. Give the request a long timeout. After a minute the answer begins, with status 200 and blank lines, so that the connection stays open; the picture follows. If the picture fails after that, the answer has an error instead of data: look for it first.",
              "生成一张图片通常要 15 到 45 秒，有时要几分钟。请把请求的超时时间设长一些。超过一分钟时，回答会先以状态码 200 和空行开始，让连接保持打开，图片随后送到。如果图片在这之后失败，回答里是 error 而不是 data，请先检查它。",
            ),
          },
          {
            type: "text",
            text: l(
              "The answer has the picture in data[0]: its address in url, or its data in b64_json. Here is the same request in Python; it saves the picture in either case.",
              "图片在回答的 data[0] 里：url 是它的地址，或者 b64_json 是它的数据。下面是用 Python 写的同一个请求，两种情况都能把图片保存下来。",
            ),
          },
          { type: "code", label: "Python · images/generations", code: IMAGE_PYTHON },
        ],
      },
      {
        id: "edit",
        title: l("Change a picture", "修改图片"),
        blocks: [
          { type: "text", text: l("Send the picture with the words for what should change. A file may have up to 20 MB.", "把图片和要改的内容一起发送。每个文件不超过 20 MB。") },
          { type: "code", label: "cURL · images/edits", code: IMAGE_EDIT_CURL },
        ],
      },
      {
        id: "billing",
        title: l("What it costs", "怎样计费"),
        blocks: [
          { type: "text", text: l("Pictures are paid by the piece, and every request makes a new one. They can’t be made through Chat Completions, Messages or Responses.", "图片按张收费，每次请求都会生成新的一张。不能通过 Chat Completions、Messages 或 Responses 生成。") },
          { type: "links", items: [{ label: l("All prices", "全部价格"), href: "/pricing" }] },
        ],
      },
    ],
  },
  {
    slug: "sdks",
    group: "api",
    title: l("Python and JavaScript", "Python 与 JavaScript"),
    description: l("Use OpenAI’s own libraries with your TokensBeat key.", "用 OpenAI 官方的库，配上 TokensBeat 密钥。"),
    sections: [
      {
        id: "key",
        title: l("Set your key", "设置密钥"),
        blocks: [
          { type: "text", text: l("The programs below read your key from the terminal you start them in.", "下面的程序会从启动它们的终端里读取密钥。") },
          { type: "code", label: "macOS / Linux / WSL · Bash", code: BASH_KEY },
          { type: "code", label: "Windows · PowerShell", code: POWERSHELL_KEY },
          {
            type: "note",
            text: l("Run them on your server or your own computer. In a web page everybody could read your key.", "请在服务器或自己的电脑上运行。放进网页里，所有人都能看到你的密钥。"),
          },
        ],
      },
      {
        id: "python",
        title: same("Python"),
        blocks: [
          { type: "code", label: "Install", code: "python -m pip install openai" },
          { type: "code", label: "Python · Chat Completions", code: CHAT_PYTHON },
          { type: "code", label: "Python · Responses", code: RESPONSES_PYTHON },
        ],
      },
      {
        id: "javascript",
        title: same("JavaScript"),
        blocks: [
          { type: "code", label: "Install", code: "npm install openai" },
          { type: "code", label: "Node.js · example.mjs", code: CHAT_NODE },
        ],
      },
      {
        id: "retries",
        title: l("Long answers", "很长的回答"),
        blocks: [
          {
            type: "text",
            text: l(
              "A model that thinks for long can take minutes. Give the client a longer timeout, or get the answer as it is written. The libraries repeat requests that ended in 429 or a 5xx error by themselves.",
              "模型思考得久，可能要等几分钟。可以把客户端的超时时间调长，或者边写边收。遇到 429 或 5xx 错误，这些库会自动重试。",
            ),
          },
        ],
      },
    ],
  },
  {
    slug: "compatible-apps",
    group: "api",
    title: l("Other apps", "其他应用"),
    description: l("Use TokensBeat in any app that lets you enter your own OpenAI-compatible service.", "在支持自定义 OpenAI 兼容服务的应用里使用 TokensBeat。"),
    sections: [
      {
        id: "settings",
        title: l("What to enter", "填写什么"),
        blocks: [
          { type: "text", text: l("Look for a setting called custom API, API address or OpenAI-compatible. The names differ from app to app.", "找到名为“自定义 API”“API 地址”或“OpenAI 兼容”的设置，不同应用的叫法不一样。") },
          {
            type: "table",
            headings: [l("Setting", "设置"), l("Value", "填写")],
            rows: [
              [l("Address", "地址"), same("https://api.tokensbeat.com/v1")],
              [l("Key", "密钥"), l("Your TokensBeat key", "你的 TokensBeat 密钥")],
              [l("Model", "模型"), l("A name from the list of models, for example {gpt}", "模型列表里的名字，例如 {gpt}")],
            ],
          },
          { type: "links", items: [{ label: l("All models", "全部模型"), href: "/docs/models" }] },
        ],
      },
      {
        id: "check",
        title: l("Check it", "检查"),
        blocks: [
          {
            type: "steps",
            items: [
              l("Send a short message in the app.", "在应用里发一条简短的消息。"),
              l("In the console, look under Access keys › Requests. The request should be there.", "在控制台打开“访问密钥 › 请求记录”，应该能看到这次请求。"),
              l("If the app answers 404, it may add /v1 by itself. Then enter https://api.tokensbeat.com as the address.", "如果应用返回 404，可能是它自己会加 /v1。这时把地址改为 https://api.tokensbeat.com。"),
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "errors",
    group: "help",
    title: l("Errors and limits", "错误与限制"),
    description: l("What an error means and what to do about it.", "各种错误是什么意思、该怎么办。"),
    sections: [
      {
        id: "format",
        title: l("What an error looks like", "错误长什么样"),
        blocks: [
          {
            type: "text",
            text: l(
              "An error comes as JSON with a code and a message. Errors about the key or the account have them at the top; errors from a model have them inside error, in the format you called. Let your program go by the HTTP status and the code, not by the words of the message.",
              "错误以 JSON 返回，带有 code 和 message。密钥和账户方面的错误，这两项在最外层；模型方面的错误，它们在 error 里，格式和你调用的接口一致。程序请按 HTTP 状态码和 code 处理，不要依赖 message 的文字。",
            ),
          },
        ],
      },
      {
        id: "codes",
        title: l("Common errors", "常见错误"),
        blocks: [
          {
            type: "table",
            headings: [l("Status", "状态"), l("Code", "代码"), l("What it means and what to do", "含义与处理")],
            rows: [
              [same("400"), same("api_key_in_query_deprecated"), l("The key stood in the address. Send it in the Authorization header.", "密钥写在了网址里。请改用 Authorization 请求头。")],
              [same("400"), same("MODEL_REQUIRED"), l("The request names no model.", "请求里没有写模型。")],
              [same("401"), l("API_KEY_REQUIRED, INVALID_API_KEY", "API_KEY_REQUIRED、INVALID_API_KEY"), l("There is no key, or no such key. Copy it again.", "没有带密钥，或密钥不存在。请重新复制。")],
              [same("401"), l("API_KEY_DISABLED, USER_INACTIVE", "API_KEY_DISABLED、USER_INACTIVE"), l("The key or the account is turned off.", "密钥或账户已停用。")],
              [same("403"), same("INSUFFICIENT_BALANCE"), l("The balance is used up. Top up.", "余额用完了。请充值。")],
              [same("403"), same("API_KEY_EXPIRED"), l("The key has reached its end date. Give it a later one, or make a new key.", "密钥已过有效期。请延长，或新建一把。")],
              [same("403"), same("ACCESS_DENIED"), l("The key’s IP restriction doesn’t let your address in.", "密钥的 IP 限制不允许你的地址。")],
              [same("403"), same("KEY_PLAN_ENDPOINT_UNSUPPORTED"), l("Keys can’t use this address of the API.", "密钥不能使用这个接口地址。")],
              [same("404"), same("MODEL_NOT_IN_PLAN"), l("No such model here, or not at this address. Ask GET /v1/models with the same key.", "没有这个模型，或它不在这个接口地址上。请用同一把密钥调用 GET /v1/models。")],
              [same("413"), same("—"), l("The request is too large.", "请求太大。")],
              [same("429"), same("API_KEY_QUOTA_EXHAUSTED"), l("The key has used its quota. Raise or reset it.", "密钥的额度用完了。请提高或重置额度。")],
              [
                same("429"),
                l("key_window_full, rate_limited", "key_window_full、rate_limited"),
                l("A spending cap of the key is used up, or there were too many requests at once. Wait as long as Retry-After says, or until the period ends.", "密钥在这段时间的消费上限用完了，或同时发来的请求太多。请按 Retry-After 等待，或等到这段时间结束。"),
              ],
              [same("429"), same("INVALID_AUTH_RATE_LIMITED"), l("Your address has sent too many wrong keys. Correct the key and wait.", "你的地址发来了太多无效的密钥。请改正后稍等再试。")],
              [same("502, 503"), same("—"), l("The model’s service failed or is busy. Try again after a moment.", "模型的服务出错或繁忙。请稍等再试。")],
            ],
          },
        ],
      },
      {
        id: "limits",
        title: l("How many requests at once", "同时能发多少请求"),
        blocks: [
          {
            type: "text",
            text: l(
              "An account can run a certain number of requests at the same time, over all its keys. Profile shows it as Concurrency limit. A request beyond that waits up to 30 seconds for a free place, then it is refused with 429.",
              "一个账户的所有密钥加起来，同时能运行的请求有上限，在“资料”里显示为“并发限制”。超出的请求最多等 30 秒，等不到空位就返回 429。",
            ),
          },
        ],
      },
      {
        id: "retries",
        title: l("Trying again", "重试"),
        blocks: [
          {
            type: "list",
            items: [
              l("Repeat a 5xx, or a 429 that says when to come back (Retry-After), after a pause. Make the pause longer each time.", "遇到 5xx，或带有 Retry-After 的 429，停一会儿再试，每次多等一些。"),
              l("Don’t repeat any other refusal as it is. Correct its cause first.", "其他拒绝不要原样重试，先解决原因。"),
              l("Before you repeat a request that may have gone through, look under Access keys › Requests, so that you don’t pay twice.", "请求可能已经成功时，重试之前先看看“访问密钥 › 请求记录”，免得付两次钱。"),
            ],
          },
        ],
      },
    ],
  },
  {
    slug: "troubleshooting",
    group: "help",
    title: l("Common problems", "常见问题"),
    description: l("The problems people run into most often.", "大家最常遇到的问题。"),
    sections: [
      {
        id: "model",
        title: l("404 MODEL_NOT_IN_PLAN", "404 MODEL_NOT_IN_PLAN"),
        blocks: [
          {
            type: "text",
            text: l(
              "The model isn’t offered, its name is spelled differently, or it answers at another address: pictures, film and speech have addresses of their own. Ask GET /v1/models with the same key and copy the name from there.",
              "这个模型没有提供，或者名字写得不一样，或者它用的是别的接口地址：图片、视频和语音各有自己的地址。用同一把密钥调用 GET /v1/models，从结果里复制名字。",
            ),
          },
          { type: "links", items: [{ label: l("All models", "全部模型"), href: "/docs/models" }] },
        ],
      },
      {
        id: "balance",
        title: l("403 INSUFFICIENT_BALANCE", "403 INSUFFICIENT_BALANCE"),
        blocks: [
          { type: "text", text: l("Your balance is used up, even if the key still has quota. Top up and try again.", "余额用完了，即使密钥还有额度也不行。充值后再试。") },
          { type: "links", items: [{ label: l("Top up", "充值"), href: "/purchase" }] },
        ],
      },
      {
        id: "codex-login",
        title: l("Codex keeps asking you to sign in", "Codex 一直要求登录"),
        blocks: [
          {
            type: "text",
            text: l(
              "In config.toml, model_provider must be tokensbeat and requires_openai_auth must be false. TOKENSBEAT_API_KEY must be set in the terminal that starts Codex. Then start Codex again.",
              "在 config.toml 里，model_provider 要写 tokensbeat，requires_openai_auth 要写 false；启动 Codex 的终端里要设置好 TOKENSBEAT_API_KEY。然后重新启动 Codex。",
            ),
          },
          { type: "links", items: [{ label: same("Codex"), href: "/docs/codex" }] },
        ],
      },
      {
        id: "url",
        title: l("An app answers 404 to every request", "应用的每个请求都返回 404"),
        blocks: [
          {
            type: "text",
            text: l(
              "The address probably has /v1 twice, or not at all. Most programs need https://api.tokensbeat.com/v1. Claude Code and apps that add /v1 themselves need https://api.tokensbeat.com.",
              "地址里可能有两个 /v1，或者一个都没有。大多数程序用 https://api.tokensbeat.com/v1；Claude Code 和会自己加 /v1 的应用，用 https://api.tokensbeat.com。",
            ),
          },
        ],
      },
      {
        id: "order-permission",
        title: l("A payment page says you have no permission", "支付页面提示没有权限"),
        blocks: [
          {
            type: "text",
            text: l(
              "The order belongs to another account than the one signed in now. Sign in to that account again, or let the order end and make a new one.",
              "这个订单属于另一个账户，不是现在登录的这个。请重新登录原来的账户，或等订单失效后重新下单。",
            ),
          },
        ],
      },
      {
        id: "support",
        title: l("Ask a person", "找人帮忙"),
        blocks: [
          {
            type: "text",
            text: l(
              "Open a ticket under Support in the console. Write when it happened, the name of the key, the model, the address you called, the status and the code. Never send the key itself.",
              "在控制台的“工单支持”里提交工单。请写明发生的时间、密钥的名字、模型、调用的地址、状态码和错误代码。不要发送密钥本身。",
            ),
          },
          { type: "links", items: [{ label: l("Open a ticket", "提交工单"), href: "/support/new" }] },
        ],
      },
    ],
  },
];
