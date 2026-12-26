export type MorphMode = "monitor" | "negotiate" | "settled";

export declare const MORPH_MODES: {
  readonly MONITOR: "monitor";
  readonly NEGOTIATE: "negotiate";
  readonly SETTLED: "settled";
};

export interface MorphSignals {
  selectedPeakHour: number | null;
  deficitKw: number;
  zeroDiesel: boolean;
  hasSettledReceipt: boolean;
  activeCruseCount: number;
}

export interface MorphDecision {
  mode: MorphMode;
  reason: string;
  suggestedPanels: string[];
}

export interface NormalizedCruseComponent {
  id: string;
  kind: string;
  [key: string]: unknown;
}

export interface NormalizedCrusePayload {
  version: 1;
  components: NormalizedCruseComponent[];
}

export interface MorphTransition {
  prevMode: MorphMode;
  nextMode: MorphMode;
  reason: string;
  suggestedPanels: string[];
  timestamp: string;
}

export interface MorphSnapshot {
  mode: MorphMode;
  reason: string;
  suggestedPanels: string[];
  signals: MorphSignals;
  cruseComponents: NormalizedCruseComponent[];
  transitionCount: number;
  lastTransition: MorphTransition | null;
}

export interface MorphController {
  getSnapshot(): MorphSnapshot;
  recordSignal(partial: Partial<MorphSignals>): MorphSnapshot;
  ingestCruse(payload: unknown): MorphSnapshot;
  subscribe(listener: (snapshot: MorphSnapshot) => void): () => void;
  bindRoot(element: unknown): () => void;
  reset(): MorphSnapshot;
}

export declare function inferMorphMode(signals?: Partial<MorphSignals>): MorphDecision;
export declare function normalizeCrusePayload(payload: unknown): NormalizedCrusePayload;
export declare function createMorphController(options?: {
  initialSignals?: Partial<MorphSignals>;
  onMorph?: (transition: MorphTransition) => void;
}): MorphController;

export declare const DIESEL_KG_CO2_PER_KWH: number;
export declare const PRIVATE_FIELD_REGISTRY: readonly string[];
export declare const PRIVACY_DISCLOSURE_TEXT: string;

export interface SealedOffer {
  originId: string;
  providerName: string;
  assetType: "solar_battery" | "v2g_fleet";
  availableKw: number;
  askCentsKwh: number;
  carbonKgPerKwh: number;
  reserveCentsKwh?: number;
  reserveCommitmentSha256?: string;
  maxRampPct?: number;
}

export interface ObjectiveWeights {
  costWeight?: number;
  carbonWeight?: number;
  fairnessWeight?: number;
}

export interface ClearingCandidate {
  id: string;
  label: string;
  solarKw: number;
  v2gKw: number;
  dieselKw: number;
  clearedKw: number;
  clearingCentsKwh: number;
  totalCostUsd: number;
  co2AvoidedKg: number;
  fairnessScore: number;
  withinBuyerCeiling: boolean;
  paretoOptimal: boolean;
  commitments: string[];
}

export interface CruseChartPayload {
  id: string;
  kind: "chart";
  title: string;
  chartType: "bar";
  labels: string[];
  series: Array<{ name: string; values: number[] }>;
  summary: string;
  unit: string;
}

export type ParetoClearingResult =
  | {
      ok: true;
      cleared: ClearingCandidate;
      frontier: ClearingCandidate[];
      cruseChart: CruseChartPayload;
      infeasibleReason: string | null;
    }
  | {
      ok: false;
      reason: string;
      field: string;
      cleared: null;
      frontier: [];
      cruseChart: null;
      infeasibleReason: string;
    };

export interface BoundaryAuditResult {
  ok: boolean;
  timestamp: string;
  direction: "outbound" | "inbound";
  targetOrigin: string;
  allowedFields: string[];
  presentFields: string[];
  blockedPrivateFields: string[];
  leakedFields: string[];
  leakCount: number;
  disclosure: string;
}

export interface ReceiptKeyPair {
  publicKeyJwk: JsonWebKey;
  keyFingerprint: string;
  privateKey: CryptoKey;
  publicKey: CryptoKey;
}

export interface SignedDispatchReceipt {
  version: 1;
  receiptId: string;
  issuedAt: string;
  algorithm: "ECDSA-P256-SHA256";
  settlement: ClearingCandidate;
  auditDigestSha256: string;
  payloadHashSha256: string;
  signatureBase64Url: string;
  publicKeyJwk: JsonWebKey;
  keyFingerprint: string;
}

export interface ReceiptVerification {
  valid: boolean;
  payloadHashMatches: boolean;
  signatureValid: boolean;
  keyFingerprint: string;
  reason: string;
}

export declare function clearSealedBids(input: {
  deficitKw: number;
  buyerCeilingCentsKwh?: number;
  policyMaxCentsKwh?: number;
  zeroDiesel?: boolean;
  weights?: ObjectiveWeights;
  offers: SealedOffer[];
}): ParetoClearingResult;

export declare function auditBoundary(input: {
  direction: "outbound" | "inbound";
  targetOrigin: string;
  payload: unknown;
  allowedFields: readonly string[];
  privateFields?: readonly string[];
}): BoundaryAuditResult;

export declare function canonicalStringify(value: unknown): string;
export declare function sha256Hex(input: string, cryptoImpl?: Crypto): Promise<string>;
export declare function createReceiptKeyPair(cryptoImpl?: Crypto): Promise<ReceiptKeyPair>;
export declare function signDispatchReceipt(input: {
  settlement: ClearingCandidate;
  auditSummary: Record<string, unknown>;
  keyPair: ReceiptKeyPair;
  issuedAt?: string;
  receiptId?: string;
  cryptoImpl?: Crypto;
}): Promise<SignedDispatchReceipt>;
export declare function verifyDispatchReceipt(receipt: SignedDispatchReceipt, cryptoImpl?: Crypto): Promise<ReceiptVerification>;
