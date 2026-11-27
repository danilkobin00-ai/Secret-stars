// Playcode browser-preview adapter. This file renders the route tree
// inside the editor preview. It is browser-only: when you add a backend
// (Cloud), promotion ignores src/app/* and mounts the routes through the
// cloud template's Astro pages instead. Keep app code out of this file.
import ReactDOM from 'react-dom/client'

import '../styles/global.css'
import Page from '../routes/index.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(<Page />)
