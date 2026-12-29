/**
 * Each page's title and description for search and sharing, in English and Chinese, the brand written TokensBeat.
 * src/seo/head.ts writes them into each prerendered page. The home page's are with its other words
 * (src/home/words.json).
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
      title: "A key for your own programs | TokensBeat",
      description: "Your own programs can use the same models as Aha, in the formats of OpenAI and of Anthropic: the address, a first request to copy, and the supported models by name.",
    },
    zh: {
      title: "一把密钥，给你自己的程序 | TokensBeat",
      description: "你自己的程序也能用上和 Aha 一样的模型，OpenAI 和 Anthropic 两种接口格式都支持。这里有接口地址、可以直接复制的第一个请求，和支持的模型名。",
    },
  },
  aha: {
    en: {
      title: "Aha: an assistant that does the work, too | TokensBeat",
      description: "Ask Aha something, hand it a file, let it search the web, write a document or make a picture, and give bots what comes back every day. In the browser and on Android phones.",
    },
    zh: {
      title: "Aha：会回答，也能把事做完 | TokensBeat",
      description: "向 Aha 提问，把文件交给它，让它上网查、写文档、画图，每天重复的事交给机器人。打开浏览器就能用，安卓手机上也有应用。",
    },
  },
  pricing: {
    en: {
      title: "Prices: pay as you go, or by the month | TokensBeat",
      description: "What every model costs, on a map, and what opens the top models. You top up from $5 or subscribe by the month, and every use takes its price from your balance.",
    },
    zh: {
      title: "价格：按量计费，或按月订阅 | TokensBeat",
      description: "每个模型的价格都标在一张图上，以及怎样才能用顶级模型。你可以从 5 美元起充值，或按月订阅，每次使用都从余额里扣掉相应费用。",
    },
  },
  help: {
    en: {
      title: "Help: guides and people | TokensBeat",
      description: "17 guides for keys, payments, the API, Codex, Claude Code and Aha, and tickets that a person answers.",
    },
    zh: {
      title: "帮助：指南与真人 | TokensBeat",
      description: "17 篇指南，讲密钥、支付、API、Codex、Claude Code 和 Aha；提交工单，由真人回复。",
    },
  },
  status: {
    en: {
      title: "Status: website, API and Aha | TokensBeat",
      description: "Whether the TokensBeat website, the API and Aha are up right now.",
    },
    zh: {
      title: "状态：网站、API 与 Aha | TokensBeat",
      description: "TokensBeat 的网站、API 和 Aha 现在是否正常。",
    },
  },
  start: {
    en: {
      title: "Get started: the console or Aha | TokensBeat",
      description: "Open the TokensBeat console for keys, models and top-ups, or Aha, the assistant. One account works for both.",
    },
    zh: {
      title: "开始使用：控制台或 Aha | TokensBeat",
      description: "打开 TokensBeat 控制台，管理密钥、模型和充值；或者打开助手 Aha。两边用同一个账户。",
    },
  },
};
