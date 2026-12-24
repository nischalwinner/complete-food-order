"use client";

import { useState } from "react";
import { Choice, Empty, LoadState } from "../kit/kit";
import { money } from "../lib/format";
import { METHOD_LABEL, ORDER_TYPE_LABEL, type OrderType, type Payment } from "../lib/types";
import { useLoad } from "../lib/use-load";
import { useWorkspace } from "./context";
import { ViewHead } from "./view-head";

type Day = { date: string; amount: number };
type Report = {
  takings: number;
  tips: number;
  orders: number;
  onlineOrders: number;
  averageOrder: number;
  byMethod: Partial<Record<Payment["method"], number>>;
  byType: Partial<Record<OrderType, number>>;
  daily: Day[];
  topItems: Array<{ name: string; quantity: number; sales: number }>;
};

const shortDate = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = (date: string): string => new Date(`${date}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

export function ReportsView(): JSX.Element {
  const { restaurant } = useWorkspace();
  const [days, setDays] = useState(7);
  const report = useLoad<Report>(`/orders/report?restaurantId=${restaurant.id}&days=${days}`, 60_000);
  const show = (amount: number): string => money(amount, restaurant.currency);
  const { data } = report;
  return (
    <>
      <ViewHead title="Reports">
        <Choice label="Period" value={days} options={[{ value: 7, label: "7 days" }, { value: 30, label: "30 days" }, { value: 90, label: "90 days" }]} onChange={setDays} />
      </ViewHead>
      {!data ? <LoadState error={report.error} retry={() => void report.reload()} what="your report" /> : (
        <>
          <dl className="w-figures w-figures-wide">
            <div><dt>Money taken</dt><dd>{show(data.takings)}</dd></div>
            <div><dt>Tips</dt><dd>{show(data.tips)}</dd></div>
            <div><dt>Orders</dt><dd>{data.orders}</dd></div>
            <div><dt>Average order</dt><dd>{show(data.averageOrder)}</dd></div>
            <div><dt>Online orders</dt><dd>{data.onlineOrders}</dd></div>
          </dl>
          <DailyChart days={data.daily} currency={restaurant.currency} />
          <div className="w-report-cols">
            <section className="w-panel">
              <h2>Best sellers</h2>
              {data.topItems.length ? (
                <table className="w-table-data">
                  <thead><tr><th scope="col">Item</th><th scope="col">Sold</th><th scope="col">Sales</th></tr></thead>
                  <tbody>{data.topItems.map((item) => <tr key={item.name}><th scope="row">{item.name}</th><td>{item.quantity}</td><td>{show(item.sales)}</td></tr>)}</tbody>
                </table>
              ) : <Empty title="No sales in this period" />}
            </section>
            <section className="w-panel">
              <h2>How guests paid</h2>
              <table className="w-table-data"><tbody>{(Object.keys(METHOD_LABEL) as Array<Payment["method"]>).map((method) => <tr key={method}><th scope="row">{METHOD_LABEL[method]}</th><td>{show(data.byMethod[method] ?? 0)}</td></tr>)}</tbody></table>
              <h2>Order types</h2>
              <table className="w-table-data"><tbody>{(Object.keys(ORDER_TYPE_LABEL) as OrderType[]).map((type) => <tr key={type}><th scope="row">{ORDER_TYPE_LABEL[type]}</th><td>{data.byType[type] ?? 0}</td></tr>)}</tbody></table>
            </section>
          </div>
        </>
      )}
    </>
  );
}

function DailyChart({ days, currency }: { days: Day[]; currency: string }): JSX.Element {
  const [active, setActive] = useState<number | null>(null);
  const highest = Math.max(...days.map((day) => day.amount));
  // Round the top gridline up to 1, 2 or 5 times a power of ten.
  const power = 10 ** Math.floor(Math.log10(Math.max(1, highest)));
  const top = highest ? ([1, 2, 5, 10].find((step) => step * power >= highest) ?? 10) * power : 100;
  const labelEvery = Math.ceil(days.length / 7);
  const day = active === null ? undefined : days[active];
  return (
    <figure className="w-panel w-chart">
      <figcaption><h2>Money taken each day</h2></figcaption>
      <div className="w-chart-body">
        <div className="w-chart-axis" aria-hidden="true"><span>{money(top, currency)}</span><span>{money(top / 2, currency)}</span><span>{money(0, currency)}</span></div>
        <div className="w-chart-plot" role="group" aria-label="Money taken each day" onPointerLeave={() => setActive(null)}>
          {days.map((entry, index) => (
            <button key={entry.date} type="button" className="w-chart-day" aria-label={`${longDate(entry.date)}: ${money(entry.amount, currency)}`}
              onPointerEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} onClick={() => setActive(index)}>
              <span style={{ height: `${(entry.amount / top) * 100}%` }} />
              {index % labelEvery === 0 ? <small>{shortDate(entry.date)}</small> : null}
            </button>
          ))}
          {day && active !== null ? (
            <div className="w-chart-tip" role="status" style={{ left: `${Math.min(88, Math.max(12, ((active + 0.5) / days.length) * 100))}%` }}><strong>{money(day.amount, currency)}</strong><span>{longDate(day.date)}</span></div>
          ) : null}
        </div>
      </div>
      <details><summary>See as a table</summary>
        <table className="w-table-data"><tbody>{days.map((entry) => <tr key={entry.date}><th scope="row">{longDate(entry.date)}</th><td>{money(entry.amount, currency)}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}
