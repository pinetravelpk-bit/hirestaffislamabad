// New job batches. Each file is imported into the live database once, the first time the
// site starts after deployment. Add a file here (and to the list) to publish a new batch.
import shifa2026 from './2026-12-shifa.json';
import profiles2026 from './2026-12-company-profiles.json';
import hospitals2026 from './2026-12-hospital-profiles.json';
import rozee2026 from './2026-12-rozee-companies.json';
const batches=[shifa2026,profiles2026,hospitals2026,rozee2026];
export default batches;
