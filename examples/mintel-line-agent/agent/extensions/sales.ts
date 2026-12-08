import sales from "@mintelligence/eve-line-sales";

import { lineSalesConfig } from "../../line-sales.config";

// Mounts the line-sales extension: the LINE channel (webhook /eve/v1/line), the demo tools
// (sales__offer_demo_form, sales__show_demo_summary, sales__record_demo_request) and the
// demo-booking instructions, with M Intelligence's company, cards and settings.
export default sales(lineSalesConfig);
