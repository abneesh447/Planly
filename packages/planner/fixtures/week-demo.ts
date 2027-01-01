import {weeklyMetrics} from "../src/index.ts";
import {start,weekEvents} from "./week.ts";

console.log(JSON.stringify(weeklyMetrics(start,weekEvents),null,2));
