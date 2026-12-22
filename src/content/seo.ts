/**
 * Each page's title and description for search and sharing, in English and Chinese, the brand written TokensBeat.
 * src/seo/head.ts writes them into each prerendered page. The home page's are with its other words
 * (src/home/words.json): its description counts the makers on the price list.
 */
import WORDS from "@/home/words.json";
import type { PageId } from "./site";

export interface SeoText {
  title: string;
  description: string;
}

export const SEO: Readonly<Record<PageId, { en: SeoText; zh: SeoText }>> = {
  home: {
    en: { title: WORDS.title.en, description: WORDS.description.en },
    zh: { title: WORDS.title.zh, description: WORDS.description.zh },
  },
  models: {
    en: {
      title: "One API key for the leading AI models | TokensBeat",
      description:
        "Anthropic, OpenAI, Google and open-weight models behind one endpoint, with key plans and a public price for every model. Pay per request from one balance.",
    },
    zh: {
      title: "一个 API Key 调用主流 AI 模型 | TokensBeat",
      description: "Anthropic、OpenAI、Google 和开放权重模型，统一一个接口地址，带 Key 方案，每个模型的价格公开可查。按请求从一份余额中扣费。",
    },
  },
  aha: {
    en: {
      title: "Aha: the agent app built on TokensBeat",
      description: "Chat with tools, research with sources, images, apps and a store at aha.tokensbeat.com, paid from your TokensBeat balance.",
    },
    zh: { title: "Aha：跑在 TokensBeat 上的 Agent 应用", description: "能用工具的对话、有出处的研究、图片、应用和商店，地址 aha.tokensbeat.com，用你的 TokensBeat 余额付费。" },
  },
  pricing: {
    en: {
      title: "Pricing: pay as you go from one balance | TokensBeat",
      description:
        "Top up by card or Link from $5, or USDT or USDC from $15, and pay per use for AI models, images and private sessions. Fees shown at checkout.",
    },
    zh: {
      title: "价格：一份余额，按量计费 | TokensBeat",
      description: "银行卡或 Link 5 美元起充，USDT 或 USDC 15 美元起；AI 模型、图片和私有会话按用量计费。手续费在结账时显示。",
    },
  },
  help: {
    en: {
      title: "Support: guides and people | TokensBeat",
      description: "17 guides for keys, billing, the APIs, Codex and Claude Code, and support tickets answered by the people who run TokensBeat.",
    },
    zh: { title: "支持：指南与真人 | TokensBeat", description: "17 篇指南，涵盖 Key、计费、各类 API、Codex 和 Claude Code；支持工单由运营 TokensBeat 的人回复。" },
  },
  status: {
    en: {
      title: "Status: website, API and Aha | TokensBeat",
      description: "Whether the TokensBeat website, API gateway and Aha are up right now, from their public health checks. No model names or prices.",
    },
    zh: { title: "状态：网站、API 与 Aha | TokensBeat", description: "根据公开的健康检查，查看 TokensBeat 网站、API 网关和 Aha 是否正常。不显示模型名称和价格。" },
  },
  start: {
    en: {
      title: "Get started: the console or Aha | TokensBeat",
      description:
        "Open the TokensBeat console for API keys, top-ups, usage, the Service Plaza and invoices, or launch Aha, the AI agent app. One account works for both.",
    },
    zh: {
      title: "开始使用：控制台或 Aha | TokensBeat",
      description: "打开 TokensBeat 控制台，管理 API Key、充值、用量、服务广场和发票；或者启动 AI Agent 应用 Aha。两边用同一个账户。",
    },
  },
};
