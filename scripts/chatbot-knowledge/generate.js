/* eslint-disable @typescript-eslint/no-require-imports */
const path = require("path");
const {
  assertKnowledgeValid,
  generateKnowledge,
  writeKnowledge,
} = require("./lib");

const outputDirectory = path.resolve(
  process.cwd(),
  "generated",
  "knowledge",
);

const result = generateKnowledge();
assertKnowledgeValid(result);
writeKnowledge(outputDirectory, result);

console.log(
  `Knowledge generated: ${result.documents.length} documents, ${result.chunks.length} chunks.`,
);
