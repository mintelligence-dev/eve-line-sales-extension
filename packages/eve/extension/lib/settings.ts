/**
 * The mounted configuration, with the values every module derives from it
 * worked out once.
 */

import { type SalesforceConfig, salesforceConfig } from "@mintelligence/eve-line-sales-core";
import extension from "../extension";

export const settings = () => extension.config;

/** Salesforce when all three values are set; otherwise requests are kept locally. */
export const salesforce = (): SalesforceConfig | undefined => salesforceConfig(extension.config.salesforce);

/** The sales team's LINE group, if one is set. */
export const salesGroupId = (): string | undefined => extension.config.salesGroupId?.trim() || undefined;
