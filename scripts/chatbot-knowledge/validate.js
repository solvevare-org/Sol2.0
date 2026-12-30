/* eslint-disable @typescript-eslint/no-require-imports */
const path = require("path");
const {
  assertKnowledgeValid,
  loadKnowledgeSources,
  readKnowledge,
} = require("./lib");

const outputDirectory = process.env.KNOWLEDGE_OUTPUT_DIRECTORY
  ? path.resolve(process.cwd(), process.env.KNOWLEDGE_OUTPUT_DIRECTORY)
  : path.resolve(process.cwd(), "generated", "knowledge");
const result = readKnowledge(outputDirectory);
result.sources = loadKnowledgeSources();
assertKnowledgeValid(result);

console.log(
  `Knowledge validated: ${result.documents.length} documents, ${result.chunks.length} chunks.`,
);
