import { runAllJobs } from "../lib/jobs";

async function main() {
  const result = await runAllJobs();
  console.log(JSON.stringify(result, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
