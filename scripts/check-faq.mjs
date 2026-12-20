#!/usr/bin/env node
// index.html 의 보이는 FAQ 와 FAQPage 구조화 데이터가 같은 내용인지 검사한다.
// 한쪽만 고치면 검색 엔진과 AI 검색이 화면과 다른 답을 읽어 간다. 푸시 전에 돌린다: node scripts/check-faq.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf-8");

const strip = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();

const ldBlocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const faqLd = ldBlocks.find((b) => b["@type"] === "FAQPage");
if (!faqLd) {
  console.error("FAQPage 구조화 데이터가 없습니다");
  process.exit(1);
}
const fromLd = faqLd.mainEntity.map((q) => ({ q: q.name, a: q.acceptedAnswer.text }));

const faqHtml = html.slice(html.indexOf('<div class="faq'));
const fromPage = [...faqHtml.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>\s*<div class="a">([\s\S]*?)<\/div>\s*<\/details>/g)].map((m) => ({
  q: strip(m[1]),
  a: [...m[2].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((p) => strip(p[1])).join(" "),
}));

const problems = [];
if (fromLd.length !== fromPage.length) problems.push(`질문 수가 다릅니다: 구조화 데이터 ${fromLd.length}개, 화면 ${fromPage.length}개`);
for (let i = 0; i < Math.min(fromLd.length, fromPage.length); i++) {
  if (fromLd[i].q !== fromPage[i].q) problems.push(`${i + 1}번 질문이 다릅니다: "${fromLd[i].q}" 와 "${fromPage[i].q}"`);
  else if (fromLd[i].a !== fromPage[i].a) problems.push(`${i + 1}번 답이 다릅니다: "${fromPage[i].q}"`);
}

if (problems.length) {
  for (const p of problems) console.error(p);
  process.exit(1);
}
console.log(`FAQ ${fromPage.length}개가 화면과 구조화 데이터에서 같습니다`);
