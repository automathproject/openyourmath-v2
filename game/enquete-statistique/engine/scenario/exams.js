import bank from "../activities/qcm.json" with { type: "json" };
import { pools } from "../exam.js";
import { ids } from "../cases/index.js";

export const examPoints = 5;
export const examPlan = ids.map((id) => [id, [1, 2, 3, 4, 5]]);
export const examGroups = pools(bank, examPlan);
