import { generateChat } from "./ollamaService.js";

// ── Static high-quality fallbacks ────────────────────────────────────────
const STATIC_ROADMAPS = {
  "React.js": [
    {
      id: "ch-1", title: "Introduction to React", status: "active", masteryScore: 0.1, attempts: 0,
      description: "Learn React fundamentals, Virtual DOM, components, and project structure.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "What is React?",    synopsis: "Learn what React is, why it was created, and why developers use it for building modern web UIs.", duration: "10 min", difficulty: "Beginner",     prerequisites: "None",             outcome: "Understand React's purpose and real-world use cases." },
        { name: "Virtual DOM",       synopsis: "Understand how the Virtual DOM works and why React uses it for efficient UI rendering.",           duration: "15 min", difficulty: "Beginner",     prerequisites: "What is React?",   outcome: "Explain how React's rendering mechanism works." },
        { name: "Components",        synopsis: "Learn how React splits UIs into reusable, independent building blocks called components.",         duration: "20 min", difficulty: "Beginner",     prerequisites: "Virtual DOM",      outcome: "Create your first functional components." },
        { name: "JSX Syntax",        synopsis: "Understand the JSX template syntax that lets you write HTML-like markup inside JavaScript.",       duration: "15 min", difficulty: "Beginner",     prerequisites: "Components",       outcome: "Write valid JSX and understand its rules." },
        { name: "Project Structure", synopsis: "Learn how a React project is organized: folders, entry points, and how components fit together.", duration: "10 min", difficulty: "Beginner",     prerequisites: "JSX Syntax",       outcome: "Set up and understand a standard React project layout." },
      ]
    },
    {
      id: "ch-2", title: "JSX & Props", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Understand JSX syntax, rendering elements, and passing read-only properties (props).",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "JSX Deep Dive",     synopsis: "Explore JSX expressions, conditional rendering, and mapping arrays to elements.",                   duration: "20 min", difficulty: "Beginner",     prerequisites: "JSX Syntax",       outcome: "Render dynamic content using JSX expressions." },
        { name: "Props Basics",      synopsis: "Learn how parent components pass data to child components using props.",                           duration: "15 min", difficulty: "Beginner",     prerequisites: "Components",       outcome: "Pass and receive props between components." },
        { name: "PropTypes",         synopsis: "Validate prop types to catch bugs early and document your component API.",                         duration: "10 min", difficulty: "Intermediate", prerequisites: "Props Basics",     outcome: "Add PropTypes validation to your components." },
        { name: "Children Prop",     synopsis: "Understand how the special `children` prop lets you compose flexible wrapper components.",         duration: "15 min", difficulty: "Intermediate", prerequisites: "Props Basics",     outcome: "Build layout wrapper components using children." },
      ]
    },
    {
      id: "ch-3", title: "State Management & Events", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Master the useState hook, event handling, and managing interactive component states.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "useState Hook",     synopsis: "Learn how to add local state to functional components using the useState hook.",                   duration: "25 min", difficulty: "Intermediate", prerequisites: "Components",       outcome: "Manage local component state with useState." },
        { name: "Event Handling",    synopsis: "Attach event listeners to elements and handle user interactions like clicks and inputs.",          duration: "15 min", difficulty: "Intermediate", prerequisites: "useState Hook",    outcome: "Handle user events and update state accordingly." },
        { name: "Controlled Inputs", synopsis: "Build forms where React state fully controls every input value — the React way of handling forms.", duration: "20 min", difficulty: "Intermediate", prerequisites: "Event Handling",  outcome: "Build fully controlled form inputs in React." },
        { name: "Lifting State Up",  synopsis: "Share state between sibling components by lifting it to their common parent.",                    duration: "20 min", difficulty: "Intermediate", prerequisites: "useState Hook",    outcome: "Share state across multiple components." },
      ]
    },
    {
      id: "ch-4", title: "useEffect Hook & Data Fetching", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Understand side-effects, component lifecycle simulations, and fetching data from API endpoints.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "useEffect Basics",  synopsis: "Learn how useEffect runs side-effects after renders, and why you need it for async operations.",   duration: "20 min", difficulty: "Intermediate", prerequisites: "useState Hook",    outcome: "Use useEffect to run code after component renders." },
        { name: "Dependency Array",  synopsis: "Control when useEffect re-runs by providing a dependency array — the most common source of bugs.", duration: "20 min", difficulty: "Intermediate", prerequisites: "useEffect Basics", outcome: "Correctly control effect re-runs with dependencies." },
        { name: "Fetch API",         synopsis: "Fetch data from REST APIs inside useEffect and display it in your component.",                     duration: "25 min", difficulty: "Intermediate", prerequisites: "Dependency Array", outcome: "Fetch and display remote data in a React component." },
        { name: "Cleanup Functions", synopsis: "Prevent memory leaks by returning cleanup functions from useEffect.",                              duration: "15 min", difficulty: "Advanced",      prerequisites: "Fetch API",        outcome: "Write memory-safe effects with cleanup." },
      ]
    },
    {
      id: "ch-5", title: "Context API & Reusable Logic", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Solve prop-drilling using React Context, and create custom hooks to reuse component logic.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "Prop Drilling Problem", synopsis: "Understand why passing props many levels deep is painful and hard to maintain.",            duration: "10 min", difficulty: "Intermediate", prerequisites: "Props Basics",     outcome: "Recognize the prop drilling anti-pattern." },
        { name: "React Context",         synopsis: "Create a Context and Provider to share global state across the component tree.",            duration: "25 min", difficulty: "Advanced",      prerequisites: "Prop Drilling Problem", outcome: "Share global data without prop drilling." },
        { name: "useContext Hook",        synopsis: "Consume Context values inside any nested component using the useContext hook.",             duration: "15 min", difficulty: "Advanced",      prerequisites: "React Context",    outcome: "Read context values inside functional components." },
        { name: "Custom Hooks",           synopsis: "Extract stateful logic into reusable custom hooks that can be shared across components.",   duration: "25 min", difficulty: "Advanced",      prerequisites: "useEffect Basics", outcome: "Build and use your own custom React hooks." },
      ]
    },
  ],
  "JavaScript": [
    {
      id: "ch-1", title: "JS Basics & Data Types", status: "active", masteryScore: 0.1, attempts: 0,
      description: "Master variable declarations, numbers, strings, booleans, arrays, and objects.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "Variables (let/const/var)", synopsis: "Learn three ways to declare variables, their scope differences, and best practices.",     duration: "15 min", difficulty: "Beginner", prerequisites: "None",    outcome: "Choose the right variable declaration for any situation." },
        { name: "Primitive Data Types",      synopsis: "Explore strings, numbers, booleans, null, undefined, and Symbol in JavaScript.",        duration: "20 min", difficulty: "Beginner", prerequisites: "Variables", outcome: "Work with all primitive types confidently." },
        { name: "Arrays",                    synopsis: "Store ordered lists of values and access them by index.",                               duration: "20 min", difficulty: "Beginner", prerequisites: "Primitives", outcome: "Create, read, and modify arrays." },
        { name: "Objects",                   synopsis: "Store key-value pairs and build complex data structures with objects.",                  duration: "20 min", difficulty: "Beginner", prerequisites: "Arrays",    outcome: "Create and manipulate JavaScript objects." },
        { name: "Type Coercion",             synopsis: "Understand how JavaScript automatically converts between types (and when it surprises you).", duration: "15 min", difficulty: "Intermediate", prerequisites: "Primitives", outcome: "Predict type coercion results and avoid bugs." },
      ]
    },
    {
      id: "ch-2", title: "Control Flow & Functions", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Write conditional statements, loops, regular functions, and arrow functions.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "if/else Conditionals", synopsis: "Control which code runs based on boolean conditions.",                                       duration: "15 min", difficulty: "Beginner",     prerequisites: "Variables",      outcome: "Write branching logic with if/else." },
        { name: "Switch Statements",    synopsis: "Efficiently handle multiple possible values with switch/case.",                               duration: "10 min", difficulty: "Beginner",     prerequisites: "if/else",        outcome: "Use switch for multi-branch logic." },
        { name: "Loops (for/while)",    synopsis: "Repeat code blocks using for loops, while loops, and for...of iterations.",                  duration: "20 min", difficulty: "Beginner",     prerequisites: "if/else",        outcome: "Iterate over data with loops." },
        { name: "Functions",            synopsis: "Create reusable blocks of code with parameters and return values.",                          duration: "20 min", difficulty: "Beginner",     prerequisites: "Loops",          outcome: "Write and call functions with parameters." },
        { name: "Arrow Functions",      synopsis: "Write concise functions using ES6 arrow syntax and understand `this` differences.",           duration: "15 min", difficulty: "Intermediate", prerequisites: "Functions",      outcome: "Convert functions to arrow syntax confidently." },
      ]
    },
    {
      id: "ch-3", title: "Arrays & Callback Methods", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Master array manipulation with map(), filter(), reduce(), and other higher-order methods.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "map()",    synopsis: "Transform every element in an array and get a new array back.",         duration: "20 min", difficulty: "Intermediate", prerequisites: "Arrow Functions", outcome: "Use map() to transform array data." },
        { name: "filter()", synopsis: "Create a new array containing only elements that pass a condition.",    duration: "15 min", difficulty: "Intermediate", prerequisites: "map()",          outcome: "Filter arrays based on conditions." },
        { name: "reduce()", synopsis: "Accumulate array values into a single result (sum, object, etc.).",     duration: "25 min", difficulty: "Intermediate", prerequisites: "filter()",       outcome: "Use reduce() for complex data aggregation." },
        { name: "find() & findIndex()", synopsis: "Locate specific elements or their position in arrays.",   duration: "10 min", difficulty: "Beginner",     prerequisites: "filter()",       outcome: "Find elements and indices in arrays." },
        { name: "Chaining Methods",     synopsis: "Combine multiple array methods to write elegant data pipelines.", duration: "15 min", difficulty: "Intermediate", prerequisites: "reduce()", outcome: "Chain array methods for complex transformations." },
      ]
    },
    {
      id: "ch-4", title: "Asynchronous JS", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Demystify call stacks, Event Loop, Promises, and async/await for network requests.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "Call Stack & Event Loop", synopsis: "Understand how JavaScript executes code and why it's single-threaded but non-blocking.",   duration: "20 min", difficulty: "Intermediate", prerequisites: "Functions",       outcome: "Explain JavaScript's concurrency model." },
        { name: "Callbacks",              synopsis: "The original async pattern — pass functions to be called when an async task completes.",      duration: "15 min", difficulty: "Intermediate", prerequisites: "Event Loop",      outcome: "Write async code using callbacks." },
        { name: "Promises",               synopsis: "A cleaner alternative to callbacks — chain .then() and .catch() for async operations.",      duration: "25 min", difficulty: "Intermediate", prerequisites: "Callbacks",       outcome: "Create and consume Promises." },
        { name: "async/await",            synopsis: "Write async code that reads like synchronous code using async/await syntax.",               duration: "20 min", difficulty: "Intermediate", prerequisites: "Promises",        outcome: "Convert Promise chains to async/await." },
      ]
    },
    {
      id: "ch-5", title: "Scope, Hoisting & Closures", status: "locked", masteryScore: 0.1, attempts: 0,
      description: "Understand lexical scoping, execution context, variable hoisting, and JavaScript closures.",
      chapterPhase: "intro", activeTopic: "",
      topics: [
        { name: "Scope (Global/Local/Block)", synopsis: "Understand where variables live and which parts of code can access them.",              duration: "15 min", difficulty: "Intermediate", prerequisites: "Variables",       outcome: "Predict variable accessibility in any scope." },
        { name: "Hoisting",                  synopsis: "Learn how JS moves declarations to the top of scope before execution.",                  duration: "15 min", difficulty: "Intermediate", prerequisites: "Scope",           outcome: "Understand and avoid hoisting surprises." },
        { name: "Closures",                  synopsis: "A function that 'remembers' variables from its outer scope even after that scope is gone.", duration: "30 min", difficulty: "Advanced",   prerequisites: "Hoisting",        outcome: "Write and use closures for data encapsulation." },
        { name: "IIFE Pattern",             synopsis: "Immediately Invoked Function Expressions — a classic pattern for private scope.",         duration: "15 min", difficulty: "Advanced",      prerequisites: "Closures",        outcome: "Use IIFEs to create isolated scopes." },
      ]
    },
  ],
};

/**
 * Returns the full structured syllabus with topic details for a subject.
 * Falls back to dynamic AI generation for unknown subjects.
 */
export async function generateSyllabus(subject) {
  const key = subject.trim();

  if (STATIC_ROADMAPS[key]) {
    console.log(`[Course Service] Returning static roadmap for: ${key}`);
    return JSON.parse(JSON.stringify(STATIC_ROADMAPS[key])); // deep copy
  }

  // Dynamic generation for unknown subjects
  console.log(`[Course Service] Generating dynamic roadmap for: ${key}...`);
  const syllabusPrompt = [
    {
      role: "system",
      content: `You are an expert curriculum designer. Generate a structured 5-chapter learning roadmap.
For each chapter, generate 3–5 topics with full detail.
Output ONLY raw valid JSON — no markdown, no explanation text.
Array format:
[{
  "id": "ch-1",
  "title": "Chapter Title",
  "description": "Short chapter description",
  "topics": [
    {
      "name": "Topic Name",
      "synopsis": "2-3 sentence description",
      "duration": "15 min",
      "difficulty": "Beginner",
      "prerequisites": "None",
      "outcome": "What student will be able to do"
    }
  ]
}]
Use ids ch-1 through ch-5. Difficulty: Beginner / Intermediate / Advanced.`
    },
    {
      role: "user",
      content: `Create a complete 5-chapter beginner-to-intermediate syllabus for: "${key}"`
    }
  ];

  try {
    const raw     = await generateChat(syllabusPrompt, { temperature: 0.2 });
    const cleaned = raw.replace(/```json|```/g, "").trim();
    const parsed  = JSON.parse(cleaned);

    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((ch, idx) => ({
        id:           ch.id || `ch-${idx + 1}`,
        title:        ch.title || `Chapter ${idx + 1}`,
        description:  ch.description || "",
        masteryScore: 0.1,
        attempts:     0,
        status:       idx === 0 ? "active" : "locked",
        chapterPhase: "intro",
        activeTopic:  "",
        topics:       (ch.topics || []).map(t => ({
          name:          t.name || "Topic",
          synopsis:      t.synopsis || "",
          duration:      t.duration || "15 min",
          difficulty:    t.difficulty || "Beginner",
          prerequisites: t.prerequisites || "None",
          outcome:       t.outcome || "",
          status:        "unseen",
          topicMastery:  0,
          assessmentScore: 0,
        })),
      }));
    }
    throw new Error("Invalid JSON from LLM");
  } catch (err) {
    console.error("[Course Service] Dynamic generation failed, using generic fallback:", err.message);
    return _genericFallback(key);
  }
}

function _genericFallback(subject) {
  const norm = subject.toLowerCase().trim();

  // ── 0. GENERAL AWARENESS / GK / MOCK PAPERS TEMPLATE ───────────────────
  if (norm.includes("general") || norm.includes("awareness") || norm.includes("gk") || norm.includes("ga ") || norm.includes("ssc") || norm.includes("solved") || norm.includes("paper") || norm.includes("mcq") || norm.includes("history") || norm.includes("polity") || norm.includes("geography") || norm.includes("science")) {
    return _buildCourse([
      {
        title: "Indian History & Heritage",
        description: "Study key milestones from Ancient, Medieval, and Modern Indian History.",
        topics: [
          { name: "Ancient & Medieval India", synopsis: "Learn about the Indus Valley Civilization, Vedic age, Maurya empire, Gupta dynasty, and Delhi Sultanate.", duration: "25 min", outcome: "Recall key dynasties and rulers." },
          { name: "Modern Freedom Struggle", synopsis: "Understand the Indian national movement, revolt of 1857, role of Mahatma Gandhi, and key freedom events.", duration: "25 min", outcome: "Detail modern history timeline events." },
          { name: "Art, Culture & Literature", synopsis: "Explore classical dances, architectural monuments, festivals, and major ancient texts.", duration: "20 min", outcome: "Identify key cultural assets." }
        ]
      },
      {
        title: "Geography, Ecology & Rivers",
        description: "Understand physical structures, resources, and environmental zones.",
        topics: [
          { name: "Physical & Indian Geography", synopsis: "Study Himalayan ranges, Peninsular plateau, coastal plains, and major rivers systems.", duration: "25 min", outcome: "Locate major geographic features." },
          { name: "Natural Resources & Climate", synopsis: "Detail soils of India, agriculture patterns, monsoon cycles, and forest types.", duration: "20 min", outcome: "Analyze soil and crop relationships." },
          { name: "Ecology & Climate Change", synopsis: "Learn about biodiversity hotspots, national parks, wildlife reserves, and conservation efforts.", duration: "20 min", outcome: "Explain ecosystem balance principles." }
        ]
      },
      {
        title: "Indian Polity & Constitution",
        description: "Analyze the governance, legal rights, and democratic structures.",
        topics: [
          { name: "Constitution & Fundamental Rights", synopsis: "Understand Preamble, Fundamental Rights (FRs), Fundamental Duties (FDs), and Directive Principles (DPSP).", duration: "25 min", outcome: "Explain core rights of citizens." },
          { name: "President, Parliament & Judiciary", synopsis: "Study roles of President, PM, Cabinet, Lok Sabha, Rajya Sabha, Supreme Court, and High Courts.", duration: "25 min", outcome: "Contrast Parliament and Judiciary powers." },
          { name: "Constitutional Bodies & Amendments", synopsis: "Examine Election Commission, UPSC, CAG, and major historical amendments.", duration: "20 min", outcome: "Explain the constitutional amendment process." }
        ]
      },
      {
        title: "General Science & Technology",
        description: "Master foundational concepts in Physics, Chemistry, Biology, and IT.",
        topics: [
          { name: "Physics & Chemistry in Daily Life", synopsis: "Explore Newton's laws, light, heat, chemical formulas, acid-bases, and daily compounds.", duration: "25 min", outcome: "Relate science principles to daily phenomena." },
          { name: "Biology & Human Physiology", synopsis: "Study human anatomy systems, nutrition, vitamins, common diseases, and botany basics.", duration: "25 min", outcome: "List vitamins, diseases, and causal agents." },
          { name: "Space, Defence & IT Systems", synopsis: "Understand Indian space missions (ISRO), defence advancements (DRDO), and basic computer networks.", duration: "20 min", outcome: "Recall major space and technology programs." }
        ]
      },
      {
        title: "MCQ Practice & Solved Papers",
        description: "Test your comprehension with solved papers, past year questions, and mock tests.",
        topics: [
          { name: "History & Geography MCQs", synopsis: "Practice objective questions with detailed explanations on historic and geographic facts.", duration: "30 min", outcome: "Solve conceptual GK questions." },
          { name: "Polity & Science Practice", synopsis: "Attempt mock exams focusing on articles of the constitution and science equations.", duration: "30 min", outcome: "Explain correct options with justification." },
          { name: "Full Mock Solved Paper", synopsis: "Complete a full-length general awareness section test to evaluate overall GK readiness.", duration: "30 min", outcome: "Evaluate GK readiness scorecard." }
        ]
      }
    ]);
  }

  // ── 1. DATABASE TEMPLATE ───────────────────────────────────────────────
  if (norm.includes("sql") || norm.includes("db") || norm.includes("database") || norm.includes("mongo") || norm.includes("postgres") || norm.includes("mysql") || norm.includes("oracle")) {

    return _buildCourse([
      {
        title: "Introduction to Databases & Queries",
        description: `Foundations of databases, schemas, and relational concepts in ${subject}.`,
        topics: [
          { name: "What is a Database?", synopsis: `Understand what ${subject} is, tables, relations, and primary keys.`, duration: "15 min", outcome: "Differentiate relational and non-relational databases." },
          { name: "First Database Query", synopsis: `Learn basic SELECT statements, projection, and simple filtering.`, duration: "20 min", outcome: "Write SELECT queries to fetch database entries." },
          { name: "Filtering & Sorting", synopsis: `Filter results using WHERE, operators, wildcard LIKE, and order via ORDER BY.`, duration: "20 min", outcome: "Filter and order data precisely." },
        ]
      },
      {
        title: "Data Manipulation (CRUD)",
        description: `Learn how to add, modify, and delete rows and tables in ${subject}.`,
        topics: [
          { name: "Insert Operations", synopsis: "Learn how to write INSERT statements to create records safely.", duration: "15 min", outcome: "Add new records into a database table." },
          { name: "Update Records", synopsis: "Modify existing records in tables safely using WHERE statements.", duration: "15 min", outcome: "Update rows without affecting incorrect rows." },
          { name: "Delete Records", synopsis: "Delete obsolete rows using DELETE, and learn difference with TRUNCATE.", duration: "15 min", outcome: "Delete rows safely." },
        ]
      },
      {
        title: "Working with Multiple Tables (Joins)",
        description: "Combine datasets from multiple tables dynamically.",
        topics: [
          { name: "Inner Joins", synopsis: "Join primary and foreign key tables to aggregate related data.", duration: "20 min", outcome: "Write basic inner join queries." },
          { name: "Left & Right Joins", synopsis: "Understand outer joins, matching entries, and how to handle null values.", duration: "25 min", outcome: "Aggregate mismatching tables using outer joins." },
          { name: "Subqueries", synopsis: "Write nested queries where one query feeds data into another query.", duration: "25 min", outcome: "Perform complex operations using subqueries." },
        ]
      },
      {
        title: "Grouping & Aggregations",
        description: "Analyze and summarize large datasets using aggregates.",
        topics: [
          { name: "Aggregate Functions", synopsis: "Use SUM, AVG, COUNT, MIN, and MAX to compute metrics.", duration: "15 min", outcome: "Compute sum and average metrics." },
          { name: "Group By Clause", synopsis: "Group aggregate summaries by attributes using GROUP BY.", duration: "20 min", outcome: "Aggregate items based on matching properties." },
          { name: "Having Clause", synopsis: "Filter group results using HAVING instead of WHERE.", duration: "15 min", outcome: "Filter aggregates effectively." },
        ]
      },
      {
        title: "Optimization & Transactions",
        description: `Advanced scaling, index optimizations, and safety in ${subject}.`,
        topics: [
          { name: "Database Indexes", synopsis: "Understand how indexes speed up searches and avoid full table scans.", duration: "20 min", outcome: "Create database indexes for optimized querying." },
          { name: "ACID Transactions", synopsis: "Ensure transaction safety using Commit and Rollback.", duration: "25 min", outcome: "Implement atomic database operations." },
          { name: "Normalization Basics", synopsis: "Organize schemas to eliminate redundancy (1NF, 2NF, 3NF).", duration: "25 min", outcome: "Design database schemas properly." },
        ]
      }
    ]);
  }

  // ── 2. PROGRAMMING LANGUAGES ────────────────────────────────────────────
  if (norm.includes("python") || norm.includes("java") || norm.includes("c++") || norm.includes("cpp") || norm.includes("c#") || norm.includes("rust") || norm.includes("go") || norm.includes("golang") || norm.includes("kotlin") || norm.includes("swift") || norm.includes("ruby") || norm.includes("php") || norm.includes("programming") || norm.includes("coding")) {
    return _buildCourse([
      {
        title: `Syntax & Fundamentals of ${subject}`,
        description: `Get started with compilation, variables, operators, and basic environment setup.`,
        topics: [
          { name: "Setup & Variables", synopsis: `Install compiler/interpreter, configure paths, and create your first variables in ${subject}.`, duration: "15 min", outcome: "Write a runnable Hello World file." },
          { name: "Primitive Data Types", synopsis: "Master string definitions, integers, floats, and booleans.", duration: "15 min", outcome: "Select and use appropriate primitive types." },
          { name: "Operators & Expressions", synopsis: "Build calculations using arithmetic, comparison, and logical operators.", duration: "15 min", outcome: "Perform arithmetic calculations in code." },
        ]
      },
      {
        title: "Control Flow & Logic",
        description: "Build logic gates using conditional decisions and loops.",
        topics: [
          { name: "If/Else Statements", synopsis: "Execute conditional code paths based on logical comparisons.", duration: "15 min", outcome: "Write branching logic." },
          { name: "Loops (For/While)", synopsis: "Run code sections repeatedly, and control loops using break/continue.", duration: "25 min", outcome: "Iterate over numbers and arrays." },
          { name: "Switch/Match Blocks", synopsis: "Handle multiple distinct cases cleanly.", duration: "15 min", outcome: "Organize multi-path logic structures." },
        ]
      },
      {
        title: "Functions & Scope",
        description: "Organize code into dry, reusable, parameter-driven blocks.",
        topics: [
          { name: "Declaring Functions", synopsis: "Define functions with input parameters and return values.", duration: "20 min", outcome: "Create reusable code snippets." },
          { name: "Variable Scope", synopsis: "Understand local scope vs global scope variables.", duration: "15 min", outcome: "Manage variable visibility." },
          { name: "Recursive Functions", synopsis: "Write functions that solve problems by calling themselves.", duration: "20 min", outcome: "Apply recursion for math operations." },
        ]
      },
      {
        title: "Structured Data Collections",
        description: "Store, access, and manipulate lists and dictionaries.",
        topics: [
          { name: "Arrays & Lists", synopsis: "Create, index, slice, and mutate lists of elements.", duration: "20 min", outcome: "Store sequence collections." },
          { name: "Maps & Dictionaries", synopsis: "Store associated key-value pairings for fast lookup.", duration: "20 min", outcome: "Manage key-value attributes." },
          { name: "String Manipulation", synopsis: "Perform splits, concatenations, substitutions, and formatting.", duration: "15 min", outcome: "Transform and format text strings." },
        ]
      },
      {
        title: "Object-Oriented Programming (OOP)",
        description: `Master classes, inheritance, encapsulation, and polymorphism in ${subject}.`,
        topics: [
          { name: "Classes & Objects", synopsis: "Instantiate stateful objects from blueprint classes.", duration: "25 min", outcome: "Design custom class objects." },
          { name: "Inheritance", synopsis: "Reuse parent code using child sub-classes.", duration: "20 min", outcome: "Build class hierarchies." },
          { name: "Encapsulation & Polymorphism", synopsis: "Hide state variables using getters/setters, and override methods.", duration: "25 min", outcome: "Secure and design class behaviors." },
        ]
      }
    ]);
  }

  // ── 3. DEVOPS & INFRASTRUCTURE / TOOLS ───────────────────────────────────
  if (norm.includes("docker") || norm.includes("kube") || norm.includes("kubernetes") || norm.includes("git") || norm.includes("github") || norm.includes("linux") || norm.includes("bash") || norm.includes("devops") || norm.includes("aws") || norm.includes("cloud")) {
    return _buildCourse([
      {
        title: `Foundations of ${subject}`,
        description: `Learn the history, setup, configuration, and basic commands of ${subject}.`,
        topics: [
          { name: "Concepts & Installation", synopsis: `Install ${subject}, verify terminal commands, and configure environment.`, duration: "15 min", outcome: `Verify setup and config of ${subject}.` },
          { name: "First CLI Session", synopsis: "Learn core commands to build, initialize, or access basic structures.", duration: "20 min", outcome: "Execute basic terminal operations." },
          { name: "Status & Logging", synopsis: "Check state, read outputs, and review logs for errors.", duration: "15 min", outcome: "Troubleshoot setup configurations." },
        ]
      },
      {
        title: "Standard Workflows & Operations",
        description: "Master daily commands and workflow operations.",
        topics: [
          { name: "Mutating State", synopsis: "Add commits, run images, or create branch paths.", duration: "20 min", outcome: "Create standard artifacts." },
          { name: "Branching & Switching", synopsis: "Navigate between versions, environments, or container states.", duration: "20 min", outcome: "Switch environment paths seamlessly." },
          { name: "Remote Sync", synopsis: "Push and pull updates with cloud systems or registries.", duration: "20 min", outcome: "Synchronize updates remotely." },
        ]
      },
      {
        title: "Volumes & Custom Configurations",
        description: "Manage custom structures, persistent storage, and setups.",
        topics: [
          { name: "Configuration Files", synopsis: "Configure environments via YAML, config, or scripting files.", duration: "25 min", outcome: "Build custom setup files." },
          { name: "Storage Bindings", synopsis: "Bind local directories to container / repository endpoints.", duration: "20 min", outcome: "Persist storage files." },
          { name: "Port Forwarding", synopsis: "Expose background services to localhost ports.", duration: "20 min", outcome: "Expose server endpoints." },
        ]
      },
      {
        title: "Multi-Service Pipelines",
        description: "Combine systems to create connected pipelines.",
        topics: [
          { name: "Multi-Service Config", synopsis: "Connect multiple services using Compose / Kubernetes specs.", duration: "25 min", outcome: "Deploy multi-service architectures." },
          { name: "Network Interfaces", synopsis: "Link isolated networks so containers can speak together.", duration: "20 min", outcome: "Manage server networks." },
          { name: "CI/CD Integration", synopsis: "Trigger automated tests on pushes or checkouts.", duration: "25 min", outcome: "Automate code quality checks." },
        ]
      },
      {
        title: "Security & Optimization",
        description: "Optimize build sizes, apply best practices, and secure setups.",
        topics: [
          { name: "Reducing Artifact Size", synopsis: "Use multi-stage builds or cleanup obsolete directories.", duration: "20 min", outcome: "Optimize deployable images/folders." },
          { name: "Secret Management", synopsis: "Secure tokens and database passwords using environment configs.", duration: "20 min", outcome: "Manage credentials safely." },
          { name: "Best Practices", synopsis: "Examine structure guidelines, styling, and checklist items.", duration: "20 min", outcome: "Apply production checkups." },
        ]
      }
    ]);
  }

  // ── 4. FRONTEND BASICS ──────────────────────────────────────────────────
  if (norm.includes("html") || norm.includes("css") || norm.includes("web design") || norm.includes("frontend") || norm.includes("tailwind") || norm.includes("bootstrap") || norm.includes("sass") || norm.includes("webpage")) {
    return _buildCourse([
      {
        title: "HTML Document Structure",
        description: "Learn web page layouts, semantic tags, and content formatting.",
        topics: [
          { name: "Core HTML Tags", synopsis: `Create headers, paragraphs, divs, and span tags inside ${subject}.`, duration: "15 min", outcome: "Structure a basic document outline." },
          { name: "Lists & Anchor Links", synopsis: "Add unordered lists, ordered lists, and hyperlinks to navigate external pages.", duration: "15 min", outcome: "Add nav lists and anchor links." },
          { name: "Form Inputs", synopsis: "Write forms containing text inputs, checkboxes, buttons, and labels.", duration: "20 min", outcome: "Create custom user forms." },
        ]
      },
      {
        title: "CSS Styles & Rules",
        description: "Add colors, typography, border properties, and selectors.",
        topics: [
          { name: "Selectors & Typography", synopsis: "Select elements via tags, classes, and IDs, and customize text fonts.", duration: "20 min", outcome: "Style text color and size." },
          { name: "CSS Box Model", synopsis: "Control margins, borders, padding, and content dimensions.", duration: "20 min", outcome: "Apply dimensions and layout offsets." },
          { name: "Specificity Rule", synopsis: "Understand how CSS determines override orders.", duration: "15 min", outcome: "Resolve CSS overriding conflicts." },
        ]
      },
      {
        title: "CSS Layouts (Flexbox & Grid)",
        description: "Position web page elements using modern layout models.",
        topics: [
          { name: "Flexbox Layout", synopsis: "Align elements along rows/columns with dynamic justification.", duration: "25 min", outcome: "Align content in rows dynamically." },
          { name: "CSS Grid", synopsis: "Establish grid templates containing columns, rows, and gaps.", duration: "25 min", outcome: "Write 2D grid alignments." },
          { name: "Z-Index & Position", synopsis: "Position elements absolutely, relatively, or fixed, and control overlapping z-index.", duration: "20 min", outcome: "Handle overlay displays." },
        ]
      },
      {
        title: "Responsive Web Design",
        description: "Ensure layout adjusts beautifully across phone, tablet, and desktop monitors.",
        topics: [
          { name: "Media Queries", synopsis: "Apply conditional CSS rules based on device viewport width.", duration: "20 min", outcome: "Create breakpoint adjustments." },
          { name: "Responsive Scaling Units", synopsis: "Write responsive lengths using rem, em, vw, and vh instead of px.", duration: "15 min", outcome: "Apply scalable sizing models." },
          { name: "Mobile First Design", synopsis: "Write default CSS rules for phone displays and build upwards.", duration: "15 min", outcome: "Design mobile-ready alignments." },
        ]
      },
      {
        title: "Transitions & Interactive Styles",
        description: "Elevate your layout using micro-interactions, animations, and shadows.",
        topics: [
          { name: "Hover & Focus States", synopsis: "Respond to user actions with hover styles.", duration: "15 min", outcome: "Build responsive button highlights." },
          { name: "Transitions", synopsis: "Smoothly interpolate CSS property values over time.", duration: "15 min", outcome: "Animate size/color updates." },
          { name: "Keyframe Animations", synopsis: "Define complex multi-step repeating page animations.", duration: "20 min", outcome: "Design custom spinners." },
        ]
      }
    ]);
  }

  // ── 5. BACKEND FRAMEWORKS ───────────────────────────────────────────────
  if (norm.includes("node") || norm.includes("express") || norm.includes("django") || norm.includes("flask") || norm.includes("laravel") || norm.includes("spring") || norm.includes("rails") || norm.includes("backend") || norm.includes("asp") || norm.includes("api")) {
    return _buildCourse([
      {
        title: `Environment & Server Setup in ${subject}`,
        description: "Launch your first backend server listener, configure params, and handle server requests.",
        topics: [
          { name: "Server Setup", synopsis: `Configure dependencies, bind local ports, and run the server for ${subject}.`, duration: "15 min", outcome: "Instantiate a running HTTP server listener." },
          { name: "Request-Response Cycle", synopsis: "Understand incoming Request objects and how to send Response headers/data.", duration: "15 min", outcome: "Process incoming client requests." },
          { name: "Environment Variables", synopsis: "Secure server settings using dotenv configuration.", duration: "15 min", outcome: "Expose and read environment variables." },
        ]
      },
      {
        title: "Routing & Middleware API Layer",
        description: "Establish API endpoints and manipulate parameters.",
        topics: [
          { name: "GET & POST Routes", synopsis: "Register GET and POST handlers to parse URL parameters and JSON payloads.", duration: "20 min", outcome: "Write JSON API routes." },
          { name: "URL Parameters & Queries", synopsis: "Extract route path variables (e.g. /users/:id) and URL query strings.", duration: "15 min", outcome: "Query resource IDs dynamically." },
          { name: "Middleware Chain", synopsis: "Intercept request cycles to validate formats, log headers, or perform authentication.", duration: "20 min", outcome: "Build custom logging middleware." },
        ]
      },
      {
        title: "Database Integration (ORM)",
        description: "Connect to database layers and manage data schemas.",
        topics: [
          { name: "Connecting Database", synopsis: "Hook server models to your local or cloud database endpoints.", duration: "20 min", outcome: "Ensure stable DB connections." },
          { name: "Model Schemas", synopsis: "Define database structures, validations, and field types.", duration: "20 min", outcome: "Build schema validator models." },
          { name: "Database Operations in Routes", synopsis: "Create, read, update, and delete database records inside request handlers.", duration: "25 min", outcome: "Integrate database operations in API controllers." },
        ]
      },
      {
        title: "Authentication & Security Checks",
        description: "Protect API endpoints and secure credentials.",
        topics: [
          { name: "Password Hashing", synopsis: "Encrypt student passwords using salt hashing algorithms (like bcrypt).", duration: "20 min", outcome: "Secure user details before DB saves." },
          { name: "JWT Authorization Tokens", synopsis: "Issue stateless web tokens on login and verify headers on private routes.", duration: "25 min", outcome: "Protect routes with bearer tokens." },
          { name: "CORS Configs", synopsis: "Configure Cross-Origin rules to lock down API permissions.", duration: "15 min", outcome: "Limit API consumption origins." },
        ]
      },
      {
        title: "Error Handling & Deployments",
        description: "Build robust fallbacks, log server faults, and deploy the application.",
        topics: [
          { name: "Global Error Handlers", synopsis: "Intercept server failures cleanly without crashing processes.", duration: "20 min", outcome: "Write global error middleware." },
          { name: "Server Deployments", synopsis: "Configure build commands, production env ports, and publish servers.", duration: "20 min", outcome: "Host code to online platforms." },
        ]
      }
    ]);
  }

  // ── 6. DEFAULT FALLBACK (GENERAL ACADEMIC) ───────────────────────────────
  return _buildCourse([
    {
      title: `Foundations of ${subject}`,
      description: `Understand the basics, nomenclature, and primary concepts of ${subject}.`,
      topics: [
        { name: `Introduction to ${subject}`, synopsis: `Learn the background, definition, and historical context of ${subject}.`, duration: "15 min", outcome: `Explain the origin and scope of ${subject}.` },
        { name: "Key Terms & Parameters", synopsis: "Understand the core definitions, abbreviations, and parameters used in the field.", duration: "20 min", outcome: "Recognize essential terms." },
        { name: "Fundamental Principles", synopsis: "Master the key rules and baseline theories that govern this subject area.", duration: "20 min", outcome: "Outline core principles." },
      ]
    },
    {
      title: "Core Concepts & Subdivisions",
      description: "Explore the internal structure, categories, and frameworks.",
      topics: [
        { name: "Primary Frameworks", synopsis: "Examine the main conceptual frameworks and classification systems.", duration: "20 min", outcome: "Categorize ideas systematically." },
        { name: "Process & Mechanics", synopsis: "Understand how components interact, function, or trigger reactions.", duration: "20 min", outcome: "Map out systemic workflows." },
      ]
    },
    {
      title: `Practical Applications of ${subject}`,
      description: "Explore how these concepts work in real-world scenarios.",
      topics: [
        { name: "Real-World Examples", synopsis: "See case studies and applications of these principles in society or industry.", duration: "20 min", outcome: "Analyze application studies." },
        { name: "Methodologies & Tools", synopsis: "Learn standard tools, equations, or methods used to work with these concepts.", duration: "20 min", outcome: "Execute standard field methods." },
      ]
    },
    {
      title: "Advanced Perspectives",
      description: "Detail critical arguments, limitations, and future trends.",
      topics: [
        { name: "Critiques & Limitations", synopsis: "Study the limitations, opposing viewpoints, and critiques of this subject area.", duration: "20 min", outcome: "Discuss limitations critically." },
        { name: "Future Horizons & Trends", synopsis: "Explore upcoming developments, modern innovations, and research directions.", duration: "20 min", outcome: "Assess future trends." },
      ]
    },
    {
      title: "Practice & Final Review",
      description: "Evaluate your overall comprehension and practice core skills.",
      topics: [
        { name: "Comprehensive Review Quiz", synopsis: "Synthesize all concepts learned across the course milestones.", duration: "30 min", outcome: "Demonstrate overall subject mastery." },
        { name: "Mock Solved Exercise", synopsis: "Practice solving key questions and review correct solutions.", duration: "20 min", outcome: "Analyze scorecard answers." },
      ]
    }
  ]);
}

function _buildCourse(chapters) {
  return chapters.map((ch, idx) => ({
    id:           `ch-${idx + 1}`,
    title:        ch.title,
    description:  ch.description || "",
    masteryScore: 0.1,
    attempts:     0,
    status:       idx === 0 ? "active" : "locked",
    chapterPhase: "intro",
    activeTopic:  "",
    topics:       ch.topics.map(t => ({
      name:          t.name,
      synopsis:      t.synopsis || "",
      duration:      t.duration || "15 min",
      difficulty:    t.difficulty || "Beginner",
      prerequisites: t.prerequisites || "None",
      outcome:       t.outcome || "",
      status:        "unseen",
      topicMastery:  0,
      assessmentScore: 0,
    })),
  }));
}

export async function generateSyllabusFromContext({ subject, textContext }) {
  console.log(`[Course Service] Generating custom textbook roadmap for: ${subject}...`);
  const syllabusPrompt = [
    {
      role: "system",
      content: `You are an expert curriculum designer. Your job is to read the textbook context provided by the user and compile a structured 5-chapter learning roadmap tailored *specifically* to teach the subjects found in that textbook.
Output ONLY raw valid JSON — no markdown, no explanation text.
Array format:
[{
  "title": "Chapter Title",
  "description": "Short chapter description",
  "topics": [
    {
      "name": "Topic Name",
      "synopsis": "2-3 sentence description",
      "duration": "15 min",
      "difficulty": "Beginner",
      "prerequisites": "None",
      "outcome": "What student will be able to do"
    }
  ]
}]`
    },
    {
      role: "user",
      content: `Subject Name: "${subject}"
Textbook Context (Table of Contents / Intro):
"""
${textContext.substring(0, 8000)}
"""`
    }
  ];

  try {
    const raw = await generateChat(syllabusPrompt, { temperature: 0.2 });
    const clean = raw.replace(/```json/g, "").replace(/```/g, "").trim();
    const chapters = JSON.parse(clean);
    return _buildCourse(chapters);
  } catch (error) {
    console.error("[Course Service] Textbook syllabus extraction failed. Falling back to template...", error.message);
    // Dynamic fallback
    return generateSyllabus(subject);
  }
}
