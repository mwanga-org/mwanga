function HealthSkeleton() {
  return (
    <div className="health" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => (
        <div className="health-item" key={index}>
          <div className="health-top">
            <span className="skeleton sk-line" style={{ width: 62 }} />
            <span className="skeleton sk-pill" />
          </div>
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "68%", height: 18 }} />
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "86%" }} />
        </div>
      ))}
    </div>
  );
}

function PanelTitleSkeleton({ width = 140 }: { width?: number }) {
  return <span className="skeleton sk-line" style={{ width, height: 24 }} aria-hidden="true" />;
}

export function OperatorLedgerSkeleton() {
  return (
    <div className="sk-table" aria-hidden="true">
      <div className="sk-table-head" />
      {[0, 1, 2, 3].map((index) => (
        <div className="sk-table-row" key={index}>
          <span className="skeleton sk-line" />
          <span className="skeleton sk-line" />
          <span className="skeleton sk-line" />
          <span className="skeleton sk-line" />
          <span className="skeleton sk-line" />
          <span className="skeleton sk-pill" />
          <span className="skeleton sk-line" />
          <span className="skeleton sk-line" />
        </div>
      ))}
    </div>
  );
}

export function DemoSkeleton() {
  return (
    <div className="stack-lg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading the demo…</span>
      <div className="page-head">
        <div className="sk-stack">
          <span className="skeleton sk-line" style={{ width: "min(340px, 70vw)", height: 46 }} />
          <span className="skeleton sk-line" style={{ width: "min(520px, 84vw)" }} />
          <span className="skeleton sk-line" style={{ width: "min(320px, 58vw)" }} />
        </div>
        <div className="sk-run">
          <span className="skeleton sk-btn" />
          <span className="skeleton sk-line" style={{ width: 160 }} />
        </div>
      </div>

      <HealthSkeleton />

      <div className="demo-layout">
        <section className="panel">
          <div className="panel-head">
            <PanelTitleSkeleton width={120} />
            <span className="skeleton sk-pill" />
          </div>
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <div className="sk-row" key={index}>
              <span className="skeleton sk-dot" />
              <div className="sk-grow">
                <span
                  className="skeleton sk-line"
                  style={{ width: `${72 - index * 6}%` }}
                />
                <span className="skeleton sk-line" style={{ width: "42%" }} />
              </div>
            </div>
          ))}
        </section>

        <aside className="stack">
          <section className="panel">
            <PanelTitleSkeleton width={110} />
            <span className="skeleton sk-line sk-gap" style={{ width: "70%" }} />
            <span className="skeleton sk-device" />
            <div className="sim-grid">
              {[0, 1, 2].map((index) => (
                <div key={index}>
                  <span className="skeleton sk-line" style={{ width: 60 }} />
                  <span className="skeleton sk-line sk-gap-sm" style={{ width: 90, height: 20 }} />
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <PanelTitleSkeleton width={120} />
            <span className="skeleton sk-line sk-gap" style={{ width: "80%" }} />
            <span className="skeleton sk-line sk-gap-sm" style={{ width: "60%" }} />
          </section>
        </aside>
      </div>
    </div>
  );
}

export function OperatorSkeleton() {
  return (
    <div className="stack-lg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading the operator console…</span>
      <div className="page-head">
        <div className="sk-stack">
          <span className="skeleton sk-line" style={{ width: "min(360px, 72vw)", height: 46 }} />
          <span className="skeleton sk-line" style={{ width: "min(440px, 80vw)" }} />
        </div>
        <div className="panel sk-note">
          <span className="skeleton sk-line" style={{ width: "100%" }} />
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "72%" }} />
        </div>
      </div>

      <div className="panel">
        <PanelTitleSkeleton width={150} />
        <span className="skeleton sk-line sk-gap" style={{ width: "min(420px, 80%)" }} />
        <div className="form-grid">
          <div className="field field-wide">
            <span className="skeleton sk-label" />
            <span className="skeleton sk-input" />
          </div>
          {[0, 1, 2].map((index) => (
            <div className="field" key={index}>
              <span className="skeleton sk-label" />
              <span className="skeleton sk-input" />
            </div>
          ))}
        </div>
        <div className="form-actions">
          <span className="skeleton sk-btn" />
        </div>
      </div>

      <section className="panel table-panel">
        <div className="panel-head">
          <PanelTitleSkeleton width={150} />
          <span className="skeleton sk-btn sk-btn-sm" />
        </div>
        <OperatorLedgerSkeleton />
      </section>
    </div>
  );
}

export function PaySkeleton() {
  return (
    <div className="stack-lg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading the lease…</span>
      <div className="page-head">
        <div className="sk-stack">
          <span className="skeleton sk-line" style={{ width: "min(280px, 60vw)", height: 46 }} />
          <span className="skeleton sk-line" style={{ width: "min(520px, 86vw)" }} />
          <span className="skeleton sk-line" style={{ width: "min(360px, 62vw)" }} />
        </div>
        <div className="wallet-bar">
          <span className="skeleton sk-btn" />
        </div>
      </div>

      <div className="pay-layout">
        <div className="stack">
          <section className="panel">
            <PanelTitleSkeleton width={170} />
            <span className="skeleton sk-line sk-gap-sm" style={{ width: 200 }} />
            <span className="skeleton sk-line sk-gap" style={{ width: "100%", height: 10 }} />
            <div className="lease-grid sk-gap">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((index) => (
                <div key={index}>
                  <span className="skeleton sk-line" style={{ width: "46%" }} />
                  <span
                    className="skeleton sk-line sk-gap-sm"
                    style={{ width: "78%", height: 16 }}
                  />
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <PanelTitleSkeleton width={220} />
            <span className="skeleton sk-line sk-gap" style={{ width: "90%" }} />
            <div className="pay-buttons sk-gap">
              {[0, 1, 2].map((index) => (
                <span className="skeleton sk-pay-option" key={index} />
              ))}
            </div>
          </section>
        </div>

        <aside className="stack">
          <section className="panel">
            <PanelTitleSkeleton width={150} />
            <span className="skeleton sk-token-card" />
          </section>
        </aside>
      </div>
    </div>
  );
}

export function SimulatorSkeleton() {
  return (
    <div className="stack-lg" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Loading the device simulator…</span>
      <div className="page-head">
        <div className="sk-stack">
          <span className="skeleton sk-line" style={{ width: "min(320px, 70vw)", height: 46 }} />
          <span className="skeleton sk-line" style={{ width: "min(420px, 84vw)" }} />
          <span className="skeleton sk-line" style={{ width: "min(360px, 72vw)" }} />
        </div>
      </div>

      <div className="sim-layout">
        <section className="panel">
          <PanelTitleSkeleton width={140} />
          <span className="skeleton sk-device" />
          <div className="sim-grid">
            {[0, 1, 2].map((index) => (
              <div key={index}>
                <span className="skeleton sk-line" style={{ width: 70 }} />
                <span className="skeleton sk-line sk-gap-sm" style={{ width: 100, height: 20 }} />
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <PanelTitleSkeleton width={120} />
          <span className="skeleton sk-input sk-gap" style={{ height: 62 }} />
          <div className="keypad sk-gap">
            {Array.from({ length: 12 }, (_, index) => (
              <span className="skeleton sk-key" key={index} />
            ))}
          </div>
          <span className="skeleton sk-btn sk-btn-wide sk-gap" />
        </section>
      </div>

      <div className="sim-lower">
        <section className="panel">
          <PanelTitleSkeleton width={150} />
          <span className="skeleton sk-line sk-gap" style={{ width: "46%" }} />
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "62%" }} />
        </section>
        <section className="panel">
          <PanelTitleSkeleton width={110} />
          <span className="skeleton sk-line sk-gap" style={{ width: "92%" }} />
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "78%" }} />
          <span className="skeleton sk-line sk-gap-sm" style={{ width: "84%" }} />
        </section>
      </div>
    </div>
  );
}
