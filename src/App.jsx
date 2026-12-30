import { BrowserRouter } from 'react-router-dom'
import { CatalogProvider } from './context/CatalogContext'
import { WishlistProvider } from './context/WishlistContext'
import { QuickViewProvider } from './context/QuickViewContext'
import SiteLayout from './components/SiteLayout'

export default function App() {
  return (
    <CatalogProvider>
      <WishlistProvider>
        <QuickViewProvider>
          <BrowserRouter>
            <SiteLayout />
          </BrowserRouter>
        </QuickViewProvider>
      </WishlistProvider>
    </CatalogProvider>
  )
}
