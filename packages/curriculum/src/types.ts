export type DifficultyLevel = 'beginner' | 'developer' | 'architect';

export type DiagramType =
  | 'network-topology'
  | 'client-server'
  | 'http-lifecycle'
  | 'sequence-diagram'
  | 'auth-flow'
  | 'database-transaction'
  | 'api-gateway'
  | 'load-balancing'
  | 'distributed-tracing'
  | 'message-queue'
  | 'graphql-resolver'
  | 'grpc-streaming'
  | 'websocket-connection'
  | 'cache-behavior'
  | 'retry-timeout'
  | 'microservices'
  | 'deployment-pipeline';

export type ExerciseCategory =
  | 'execute-request'
  | 'predict-response'
  | 'complete-code'
  | 'fix-backend'
  | 'design-endpoint'
  | 'interpret-status'
  | 'validate-schema'
  | 'investigate-failure'
  | 'compare-architectures'
  | 'configure-request'
  | 'inspect-database'
  | 'write-test';

export interface CodeExample {
  language: string;
  label: string;
  code: string;
}

export interface LiveRequestPreset {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';
  path: string;
  headers?: Record<string, string>;
  queryParams?: Record<string, string>;
  body?: unknown;
  description: string;
}

export interface DiagramStep {
  id?: string;
  stepNumber: number;
  actor: string;
  target: string;
  label: string;
  detail: string;
  whyItMatters?: string;
  operation?: string;
  inputPayload?: string;
  outputPayload?: string;
  stateChanges?: string[];
  metrics?: Record<string, string>;
  codeSnippet?: string;
  cameraTarget?: string;
  stateSurface: 'positive' | 'warning' | 'database' | 'processing' | 'neutral' | 'success';
}

export interface MistakeItem {
  mistake: string;
  whyItFails: string;
  fix: string;
}

export interface ComparisonRow {
  criterion: string;
  current: string;
  alternative: string;
}

export interface Exercise {
  id: string;
  moduleId: number;
  category: ExerciseCategory;
  title: string;
  objective: string;
  instructions: string;
  startingState: {
    method?: string;
    path?: string;
    headers?: Record<string, string>;
    body?: string;
    code?: string;
    language?: string;
  };
  expectedOutcome: string;
  hints: string[];
  validationRule: {
    type: 'http-status' | 'json-field' | 'code-contains' | 'regex-match' | 'exact-choice';
    expectedStatus?: number;
    expectedField?: string;
    expectedValue?: string;
    requiredTokens?: string[];
    pattern?: string;
  };
  explanation: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface InterviewQuestion {
  question: string;
  answer: string;
}

export interface AuthoritativeLink {
  title: string;
  url: string;
  source: string;
}

export interface CurriculumModule {
  id: number;
  slug: string;
  level: number;
  levelTitle: string;
  title: string;
  shortTitle?: string;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  prerequisites: number[];
  predictionQuestion?: {
    question: string;
    answer: string;
  };
  learningObjectives?: string[];

  // 24-Point Educational Progression
  problemStatement: string;
  whyExistingFail: string;
  simpleExplanation: string;
  analogy: {
    domain: 'restaurant' | 'library' | 'online-shopping' | 'railway-booking' | 'college-management' | 'engineering';
    title: string;
    narrative: string;
  };
  formalDefinition: string;
  modes: {
    beginner: string;
    developer: string;
    architect: string;
  };
  diagramType: DiagramType;
  diagramSteps: DiagramStep[];
  syntaxAndImplementation: CodeExample[];
  liveRequestPreset: LiveRequestPreset;
  expectedOutputSample: string;
  internalProcessInspection: string;
  commonMistakes: MistakeItem[];
  failureHandling: string;
  advantages: string[];
  disadvantages: string[];
  comparisons: {
    alternativeName: string;
    rows: ComparisonRow[];
  };
  productionUseCases: string[];
  guidedPractice: string;
  independentPractice: string;
  exercises: Exercise[];
  quiz: QuizQuestion[];
  interviewQuestions: InterviewQuestion[];
  summary: string[];
  authoritativeLinks: AuthoritativeLink[];
  nextModuleSlug: string | null;
}

export interface LevelInfo {
  level: number;
  title: string;
  description: string;
  difficulty: DifficultyLevel;
  moduleIds: number[];
}

export interface CapstoneProject {
  id: number;
  moduleId: number;
  slug: string;
  title: string;
  problemStatement: string;
  functionalRequirements: string[];
  nonFunctionalRequirements: string[];
  architectureSummary: string;
  databaseSchema: string;
  apiContracts: string[];
  endpointImplementations: string[];
  authenticationRequirements: string;
  testingStrategy: string[];
  documentationRequirements: string[];
  monitoringMetrics: string[];
  deploymentInstructions: string[];
  engineeringTradeoffs: string[];
  interviewQuestions: InterviewQuestion[];
  evaluationRubric: { criterion: string; weight: string; passingStandard: string }[];
}

export interface EncyclopediaEntry {
  id: string;
  category:
    | 'HTTP Methods'
    | 'Status Codes'
    | 'HTTP Headers'
    | 'Media Types'
    | 'Authentication'
    | 'REST'
    | 'OpenAPI'
    | 'GraphQL'
    | 'gRPC'
    | 'WebSocket'
    | 'SSE & Webhooks'
    | 'cURL & CLI'
    | 'Distributed Systems'
    | 'Security'
    | 'Cloud Architecture';
  term: string;
  summary: string;
  syntax?: string;
  example?: string;
  limitations?: string;
  relatedModuleIds: number[];
  specificationRef: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  analogy?: string;
  relatedModuleIds: number[];
}
