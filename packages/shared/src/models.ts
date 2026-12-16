export type ModelPricing = {
	inputUsdPerMillionTokens: number;
	outputUsdPerMillionTokens: number;
};

export type SupportedProvider = "openai" | "anthropic";

type SupportedChatModelDefinition = {
	id: string;
	provider: SupportedProvider;
	pricing: ModelPricing;
};

export const SUPPORTED_CHAT_MODELS = [
	{
		id: "claude-sonnet-4-6",
		provider: "anthropic",
		pricing: {
			inputUsdPerMillionTokens: 3,
			outputUsdPerMillionTokens: 15,
		},
	},
	{
		id: "claude-haiku-4-5",
		provider: "anthropic",
		pricing: {
			inputUsdPerMillionTokens: 1,
			outputUsdPerMillionTokens: 5,
		},
	},
	{
		id: "claude-opus-4-6",
		provider: "anthropic",
		pricing: {
			inputUsdPerMillionTokens: 5,
			outputUsdPerMillionTokens: 25,
		},
	},
	{
		id: "gpt-5.4",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 2.5,
			outputUsdPerMillionTokens: 15,
		},
	},
	{
		id: "gpt-5.4-mini",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.75,
			outputUsdPerMillionTokens: 4.5,
		},
	},
	{
		id: "gpt-5.4-nano",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.2,
			outputUsdPerMillionTokens: 1.25,
		},
	},
	{
		id: "openrouter/free",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.001,
			outputUsdPerMillionTokens: 0.001,
		},
	},
	{
		id: "deepseek/deepseek-v4.1-flash-1214",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.15,
			outputUsdPerMillionTokens: 0.60,
		},
	},
	{
		id: "gpt-4o-mini",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.15,
			outputUsdPerMillionTokens: 0.60,
		},
	},
	{
		id: "gpt-5.6-luna",
		provider: "openai",
		pricing: {
			inputUsdPerMillionTokens: 0.10,
			outputUsdPerMillionTokens: .60,
		},
	}
] as const satisfies readonly SupportedChatModelDefinition[];

export type SupportedChatModel = (typeof SUPPORTED_CHAT_MODELS)[number];

export type SupportedChatModelId = SupportedChatModel["id"];

export function findSupportedChatModel(modelId: string) {
	return SUPPORTED_CHAT_MODELS.find((model) => model.id === modelId);
}

export const DEFAULT_CHAT_MODEL_ID: SupportedChatModelId = "gpt-5.4";
