// Role knowledge base: grounds both the offline engine and the LLM prompts.
// Skill = [name, regex of profile keywords, hours-from-scratch, importance 1-3, activity, milestone]
const S=([n,k,h,w,a,m])=>({n,k,h,w,a,m});
const P=(t,l,d,s,del)=>({t,l,d,s,del});
export const ROLES={
ml:{title:'AI/ML Engineer',kw:['artificial intelligence','mathematics','problem solving'],skills:[
 ['Python','python',20,3,'Solve 15 practice problems and build a small CLI tool','Write clean Python with functions, classes and file I/O'],
 ['Math for ML (Statistics & Linear Algebra)','math|statist|linear',24,3,'Work through vectors, matrices, probability and distributions with NumPy','Explain mean/variance, dot products and gradients with code'],
 ['Data Analysis (NumPy & Pandas)','pandas|numpy|data analy',18,2,'Clean and explore a public Kaggle dataset end to end','Publish an EDA notebook with 5 insights'],
 ['Machine Learning Fundamentals','machine learning|scikit|\\bml\\b',28,3,'Train regression and classification models with scikit-learn','Build a baseline model and evaluate it with proper metrics'],
 ['Deep Learning','deep learning|pytorch|tensorflow|neural',26,2,'Build a small neural network in PyTorch','Train a CNN or text classifier and plot learning curves'],
 ['Model Deployment','deploy|mlops|docker|flask|fastapi',14,1,'Serve a trained model through a FastAPI endpoint','Call your model from a simple web page']].map(S),
 projects:[P('Student Marks Predictor','Beginner','Predict exam scores from study habits using regression.',['Python','Pandas','scikit-learn'],['Notebook with EDA','Trained model + metrics','README with findings']),
  P('Image or Text Classifier App','Intermediate','Train a classifier and serve it behind a small web UI.',['Deep Learning','FastAPI','Evaluation'],['Training script','Deployed demo','Model card'])],
 prep:['Be ready to explain bias vs variance, overfitting and train/validation/test splits in plain words.','Practise Python + NumPy coding rounds and basic probability questions.','Walk through one project: data, model choice, metric, what you would improve.']},
ds:{title:'Data Scientist',kw:['data & analytics','mathematics','artificial intelligence'],skills:[
 ['Python','python',20,3,'Practise loops, functions and file handling with small scripts','Automate a data-cleaning task in Python'],
 ['Statistics & Probability','statist|probab|math',22,3,'Study distributions, hypothesis tests and confidence intervals','Run and interpret an A/B test on sample data'],
 ['SQL','sql',14,3,'Solve 30 SQL query problems (joins, aggregates, windows)','Answer business questions from a relational database'],
 ['Data Visualisation','visuali|matplotlib|tableau|power bi',12,2,'Recreate 3 charts from news articles with Matplotlib or Plotly','Build a one-page dashboard that tells a story'],
 ['Machine Learning Fundamentals','machine learning|scikit|\\bml\\b',26,2,'Train and compare models on a tabular dataset','Cross-validate and explain feature importance'],
 ['Business Analytics & Storytelling','analytic|storytell|excel',10,1,'Write a one-page insights memo for a non-technical reader','Present findings with a clear recommendation']].map(S),
 projects:[P('Sales or Cricket Data Dashboard','Beginner','Explore a public dataset and publish an interactive dashboard.',['SQL','Visualisation','Pandas'],['Cleaned dataset','Dashboard link','Insights memo']),
  P('Customer Churn Analysis','Intermediate','Find drivers of churn and build a predictive model.',['Statistics','ML','Storytelling'],['Notebook','Model comparison','Business recommendation deck'])],
 prep:['Expect SQL window-function and group-by questions in nearly every screening.','Practise explaining p-values, correlation vs causation and A/B tests simply.','Prepare a case study: question, data, method, decision it enabled.']},
fs:{title:'Full Stack Developer',kw:['web development','problem solving','frontend / ui'],skills:[
 ['HTML & CSS','html|css',12,2,'Clone two real landing pages with Flexbox and Grid','Ship a responsive multi-page site'],
 ['JavaScript','javascript|\\bjs\\b',24,3,'Build DOM-based mini apps (todo, quiz, weather)','Fetch data from an API and render it with async/await'],
 ['React','react|vue|angular',22,3,'Rebuild one of your JS apps in React with hooks','Build a multi-component app with state and routing'],
 ['Backend with Node & Express','node|express|django|backend|flask',22,3,'Create a REST API with CRUD routes and validation','Run an authenticated API locally'],
 ['Databases','sql|mongo|database|postgres',18,3,'Model data and connect your API to PostgreSQL or MongoDB','Persist and query real app data'],
 ['Git & APIs','\\bgit\\b|github|\\bapi',8,2,'Use branches, pull requests and consume 2 public APIs','Maintain a project with clean commits and a PR history']].map(S),
 projects:[P('Personal Portfolio + Blog','Beginner','Responsive portfolio with a small blog powered by an API.',['HTML/CSS','JavaScript','Git'],['Live site','Clean repo','Lighthouse score > 90']),
  P('Task Manager with Auth','Intermediate','Full stack app with login, CRUD and a database.',['React','Node','Database'],['Deployed app','API docs','Tests for core routes'])],
 prep:['Be able to explain the request lifecycle: browser to server to database and back.','Practise JS closures, promises and array methods, which are common screening topics.','Prepare to demo one deployed full stack project and justify design choices.']},
fe:{title:'Frontend Developer',kw:['frontend / ui','web development'],skills:[
 ['HTML & CSS','html|css',12,3,'Clone two landing pages with Flexbox and Grid','Ship a responsive site'],
 ['JavaScript','javascript|\\bjs\\b',24,3,'Build interactive mini apps without frameworks','Handle events, async calls and state'],
 ['React','react|vue|angular',22,3,'Rebuild your apps as React components','Build a routed multi-view app'],
 ['TypeScript','typescript|\\bts\\b',12,2,'Convert a React app to TypeScript','Type props, state and API responses'],
 ['Responsive UI & Accessibility','responsive|accessib|tailwind|a11y',10,2,'Audit a site with Lighthouse and fix issues','Meet WCAG basics: contrast, labels, keyboard'],
 ['Testing & Performance','test|jest|performance',10,1,'Write component tests and optimise bundle size','Add tests and a performance budget']].map(S),
 projects:[P('Design-System Component Library','Intermediate','Build reusable accessible components with docs.',['React','TypeScript','A11y'],['Published storybook','Tests','README']),
  P('Weather or Movie Explorer','Beginner','Search, filter and favourite items from a public API.',['JavaScript','API','CSS'],['Live demo','Responsive layout'])],
 prep:['Expect questions on the browser rendering path, the box model and flexbox/grid.','Practise building a small UI component live in 30 minutes.','Know React re-rendering, keys and effects well.']},
devops:{title:'DevOps / Cloud Engineer',kw:['cloud & infrastructure','problem solving'],skills:[
 ['Linux & Shell','linux|shell|bash',16,3,'Complete 20 command-line challenges and write 3 bash scripts','Administer a Linux box from the terminal'],
 ['Git & CI/CD','\\bci\\b|github actions|\\bgit\\b',12,3,'Add a GitHub Actions pipeline to a project','Pipeline that tests and builds on every push'],
 ['Docker','docker|container',12,3,'Containerise an app with a multi-stage Dockerfile','Run app + database with Docker Compose'],
 ['Cloud Basics','aws|azure|gcp|cloud',20,3,'Deploy an app on AWS/GCP free tier with IAM and a VPC','Explain compute, storage, networking and IAM'],
 ['Kubernetes','kubernetes|k8s',20,2,'Deploy and scale an app on a local cluster (kind/minikube)','Rolling update with health checks'],
 ['Infrastructure as Code & Monitoring','terraform|monitor|prometheus|ansible',16,1,'Provision cloud resources with Terraform and add basic alerts','Reproducible infra with a dashboard']].map(S),
 projects:[P('Dockerised App with CI/CD','Beginner','Containerise a web app and auto-deploy on push.',['Docker','GitHub Actions','Linux'],['Pipeline','Dockerfile','Deploy link']),
  P('Terraform-Provisioned Cloud Stack','Intermediate','Provision networking, compute and monitoring as code.',['Terraform','Cloud','Monitoring'],['IaC repo','Architecture diagram','Runbook'])],
 prep:['Be ready to explain what happens from git push to production.','Practise Linux troubleshooting scenarios (disk, ports, permissions).','Know Docker vs VM, load balancing and IAM least-privilege.']}
};

// Per-role scaffolding data: stack, folder layout, build order, resume-impact phrasing
export const SCAFFOLD={
ml:{stack:['Python','pandas','scikit-learn','FastAPI'],impact:'achieving [X]% accuracy on [N] test samples',build:['Load, clean and explore the data; write down 3 hypotheses','Train a baseline model, then improve it while tracking metrics','Wrap the model in an API or small UI and add a model card'],
 tree:['data/raw/','data/processed/','notebooks/','  01_eda.ipynb','src/','  features.py','  train.py','  evaluate.py','  app.py','models/','tests/','requirements.txt','README.md']},
ds:{stack:['Python','SQL','pandas','Plotly'],impact:'surfacing [N] insights that could [business impact]',build:['Define the business question and load data into a database','Write SQL and Python analysis, then validate findings','Build the dashboard and write the insights memo'],
 tree:['data/','sql/','  schema.sql','  queries.sql','notebooks/','  01_cleaning.ipynb','  02_analysis.ipynb','dashboard/','reports/','  insights_memo.md','requirements.txt','README.md']},
fs:{stack:['React','Node.js','Express','PostgreSQL'],impact:'serving [N] test users at [X] ms median latency',build:['Design the data model and REST endpoints','Build the UI and connect it to the API','Add authentication and persist data in the database'],
 tree:['client/','  src/components/','  src/pages/','  package.json','server/','  routes/','  models/','  middleware/','  index.js','db/','  schema.sql','.env.example','README.md']},
fe:{stack:['React','TypeScript','Vite','Testing Library'],impact:'raising Lighthouse accessibility from [X] to [Y]',build:['Break the UI into components and set up types and tooling','Implement states, interactions and API integration','Fix accessibility and performance issues found with Lighthouse'],
 tree:['src/','  components/','  hooks/','  pages/','  styles/','  types/','tests/','public/','package.json','tsconfig.json','README.md']},
devops:{stack:['Docker','GitHub Actions','Terraform','Linux'],impact:'cutting deploy time from [X] min to [Y] min',build:['Containerise the app and run it locally with Compose','Automate build and test in a CI pipeline','Provision infrastructure as code and add monitoring'],
 tree:['app/','  Dockerfile','  docker-compose.yml','.github/workflows/','  ci.yml','infra/','  main.tf','  variables.tf','scripts/','docs/','  architecture.md','  runbook.md','README.md']}};

// Real, stable learning resources (matched to skill names by regex)
export const RES=[['python','Python tutorial (python.org)','https://docs.python.org/3/tutorial/'],['python','Kaggle Learn: Python','https://www.kaggle.com/learn/python'],
['math|statist|linear','Khan Academy: Statistics & Probability','https://www.khanacademy.org/math/statistics-probability'],['math|linear','3Blue1Brown: Linear Algebra','https://www.3blue1brown.com/topics/linear-algebra'],
['pandas|numpy|data analy','Kaggle Learn: Pandas','https://www.kaggle.com/learn/pandas'],['machine learning','Kaggle: Intro to Machine Learning','https://www.kaggle.com/learn/intro-to-machine-learning'],['machine learning','scikit-learn user guide','https://scikit-learn.org/stable/user_guide.html'],
['deep learning','PyTorch tutorials','https://pytorch.org/tutorials/'],['deploy','FastAPI tutorial','https://fastapi.tiangolo.com/tutorial/'],['sql','SQLBolt interactive SQL lessons','https://sqlbolt.com/'],
['visuali','Kaggle Learn: Data Visualization','https://www.kaggle.com/learn/data-visualization'],['html|css','MDN Learn Web Development','https://developer.mozilla.org/en-US/docs/Learn'],['javascript','The Modern JavaScript Tutorial','https://javascript.info/'],
['react','React docs: Learn','https://react.dev/learn'],['node|backend','Express getting started','https://expressjs.com/en/starter/installing.html'],['database','PostgreSQL Tutorial','https://www.postgresqltutorial.com/'],
['git','Pro Git book','https://git-scm.com/book/en/v2'],['ci/cd','GitHub Actions docs','https://docs.github.com/en/actions'],['typescript','TypeScript Handbook','https://www.typescriptlang.org/docs/handbook/intro.html'],
['responsive|accessib','web.dev: Learn Accessibility','https://web.dev/learn/accessibility'],['testing','Testing Library docs','https://testing-library.com/docs/'],['linux','Linux Journey','https://linuxjourney.com/'],
['docker','Docker: Get started','https://docs.docker.com/get-started/'],['cloud','AWS: Getting started','https://aws.amazon.com/getting-started/'],['kubernetes','Kubernetes Basics tutorial','https://kubernetes.io/docs/tutorials/kubernetes-basics/'],['infrastructure','Terraform tutorials','https://developer.hashicorp.com/terraform/tutorials']];
