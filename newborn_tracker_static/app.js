// Simple newborn symptom tracker
// This app stores entries in localStorage and provides basic import/export.

const { useState, useEffect } = React;

function App() {
  // Load entries from localStorage or default to empty array
  const [entries, setEntries] = useState(() => {
    try {
      const stored = localStorage.getItem('newborn-symptom-entries');
      return stored ? JSON.parse(stored) : [];
    } catch (e) {
      console.error('Failed to parse stored entries', e);
      return [];
    }
  });

  // Form state
  const [severity, setSeverity] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');

  // Persist entries to localStorage whenever they change
  useEffect(() => {
    try {
      localStorage.setItem('newborn-symptom-entries', JSON.stringify(entries));
    } catch (e) {
      console.error('Failed to save entries', e);
    }
  }, [entries]);

  // Add a new entry with the current form data
  const handleAddEntry = () => {
    if (!severity || !description) {
      alert('Please enter a severity and description');
      return;
    }
    const entry = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      severity,
      description,
      notes
    };
    setEntries(prev => [...prev, entry]);
    setSeverity('');
    setDescription('');
    setNotes('');
  };

  // Generate a CSV from the entries
  const generateCsv = () => {
    const header = ['timestamp', 'severity', 'description', 'notes'];
    const lines = entries.map(e => {
      return [e.timestamp, e.severity, e.description, e.notes].map(field => {
        const v = String(field || '').replace(/"/g, '""');
        return '"' + v + '"';
      }).join(',');
    });
    return [header.join(','), ...lines].join('\n');
  };

  // Trigger download of CSV
  const handleExport = () => {
    const csv = generateCsv();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'symptom_log.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Parse imported CSV file and merge entries
  const handleImport = event => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target.result;
      const lines = text.trim().split(/\r?\n/);
      if (!lines.length) return;
      // Assume first line is header
      const imported = [];
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        // Simple CSV parsing: split by comma not inside quotes
        const values = [];
        let cur = '';
        let inQ = false;
        for (let j = 0; j < line.length; j++) {
          const ch = line[j];
          if (ch === '"') {
            // Check double quotes
            if (inQ && line[j + 1] === '"') {
              cur += '"';
              j++;
            } else {
              inQ = !inQ;
            }
          } else if (ch === ',' && !inQ) {
            values.push(cur);
            cur = '';
          } else {
            cur += ch;
          }
        }
        values.push(cur);
        const [timestamp, severity, description, notes] = values;
        imported.push({
          id: Date.now() + i,
          timestamp,
          severity,
          description,
          notes
        });
      }
      setEntries(prev => [...prev, ...imported]);
      // reset the file input
      event.target.value = '';
    };
    reader.readAsText(file);
  };

  return React.createElement('div', null,
    React.createElement('div', { className: 'form' },
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', null, 'Severity (1-5)'),
        React.createElement('input', {
          type: 'number',
          min: 1,
          max: 5,
          value: severity,
          onChange: e => setSeverity(e.target.value)
        })
      ),
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', null, 'Description'),
        React.createElement('input', {
          type: 'text',
          value: description,
          onChange: e => setDescription(e.target.value)
        })
      ),
      React.createElement('div', { className: 'form-group' },
        React.createElement('label', null, 'Notes (optional)'),
        React.createElement('textarea', {
          rows: 3,
          value: notes,
          onChange: e => setNotes(e.target.value)
        })
      ),
      React.createElement('button', { onClick: handleAddEntry }, 'Add Entry')
    ),
    React.createElement('div', { className: 'import-export' },
      React.createElement('button', { onClick: handleExport, disabled: entries.length === 0 }, 'Export CSV'),
      React.createElement('input', {
        type: 'file',
        accept: '.csv',
        onChange: handleImport,
        style: { marginLeft: '10px' }
      })
    ),
    React.createElement('div', { className: 'entries' },
      entries.map(entry =>
        React.createElement('div', { className: 'entry', key: entry.id },
          React.createElement('h3', null, new Date(entry.timestamp).toLocaleString()),
          React.createElement('p', null, React.createElement('strong', null, 'Severity: '), entry.severity),
          React.createElement('p', null, React.createElement('strong', null, 'Description: '), entry.description),
          entry.notes ? React.createElement('p', null, React.createElement('strong', null, 'Notes: '), entry.notes) : null
        )
      )
    )
  );
}

// Mount the app once the DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('root');
  const app = React.createElement(App);
  ReactDOM.createRoot(root).render(app);
});