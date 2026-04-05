import fs from "node:fs/promises";
import path from "node:path";

import { buildCorpus } from "@/src/lib/ingest";

async function main() {
  const corpus = await buildCorpus();
  const outputPath = path.join(process.cwd(), "data", "processed", "corpus.json");
  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, JSON.stringify(corpus, null, 2));

  console.log(
    JSON.stringify(
      {
        outputPath,
        newsletters: corpus.documents.filter((document) => document.kind === "newsletter").length,
        podcasts: corpus.documents.filter((document) => document.kind === "podcast").length
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
