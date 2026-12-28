
export function exportCSV(data, fileName) {
    if (!data || data.length === 0) {
      alert('No records available to export.')
      return
    }
  
    const headers = Object.keys(data[0])
  
    const csvRows = [
      headers.join(','),
      ...data.map((row) =>
        headers.map((header) => {
          const value = row[header] ?? ''
          return `"${String(value).replace(/"/g, '""')}"`
        }).join(',')
      ),
    ]
  
    const csvContent = '\uFEFF' + csvRows.join('\n')
    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    })
  
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
  
    link.href = url
    link.download = `${fileName}.csv`
    link.click()
  
    URL.revokeObjectURL(url)
  }
  