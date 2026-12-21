# CodeCompass: instructions for Claude

CodeCompass is a machine task: a MERN + TypeScript app that indexes a Git repo
(AST chunking, hybrid retrieval, tool-using agent) and answers questions with
verified `file:Lstart-Lend` citations. Full spec:
`../Machine Task, a RAG  & LangChain.pdf`.

## How to work with me

1. **Ask before writing anything.** Before creating or changing any code,
   config or file, explain what you will write and why, then wait for my
   explicit approval. Approval for one step does not cover the next step.
2. **Ask before installing anything.** Name each package and say why it is
   needed before you install it.
3. **No unnecessary code.** Write only what the current step needs. No extra
   features, no speculative abstractions, no "might be useful later" code.
4. **One step at a time.** Break the work into small steps and finish and
   verify one step before starting the next.
5. **Verify everything you write.** After each step, run the relevant check
   (type-check, build, test, or start the app) and show me the result. Never
   say something works without checking it.
6. **Explain everything you wrote.** After each step, explain each file and
   each important line: what it does and why it is there.
7. **Keep explanations simple.** Short sentences and step-by-step lists, not
   long paragraphs.
