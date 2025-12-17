class CustomProductPage {
    constructor() {
      this.currentImageIndex = 0;
      this.images = [];
      this.selectedPurchaseType = 'single';
      this.selectedVariants = {
        single: null,
        double1: null,
        double2: null
      };
      
      this.init();
    }
  
    init() {
      this.cacheElements();
      this.setupImages();
      this.attachEventListeners();
      this.calculatePricing();
      this.setDefaultSelections();
    }
  
    cacheElements() {
      this.mainImage = document.getElementById('main-product-image');
      this.thumbnails = document.querySelectorAll('.thumbnail');
      this.indicators = document.querySelectorAll('.gallery-indicators .indicator');
      this.prevBtn = document.querySelector('.gallery-nav.prev');
      this.nextBtn = document.querySelector('.gallery-nav.next');
      this.purchaseTypeRadios = document.querySelectorAll('input[name="purchase-type"]');
      this.flavorRadios = document.querySelectorAll('input[type="radio"][name^="flavor"]');
      this.addToCartBtn = document.getElementById('add-to-cart');
      this.singleContent = document.querySelector('.single-content');
      this.doubleContent = document.querySelector('.double-content');
    }
  
    setupImages() {
      this.thumbnails.forEach(thumb => {
        this.images.push(thumb.dataset.imageUrl);
      });
    }
  
    attachEventListeners() {
      // Thumbnail clicks
      this.thumbnails.forEach(thumb => {
        thumb.addEventListener('click', (e) => {
          const index = parseInt(e.currentTarget.dataset.index);
          this.updateMainImage(index);
        });
      });
  
      // Gallery navigation
      this.prevBtn.addEventListener('click', () => this.navigateGallery(-1));
      this.nextBtn.addEventListener('click', () => this.navigateGallery(1));
  
      // Purchase type change
      this.purchaseTypeRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          this.selectedPurchaseType = e.target.value;
          this.togglePurchaseContent();
          this.calculatePricing();
        });
      });
  
      // Flavor selection
      this.flavorRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
          const selector = e.target.closest('.flavor-options').dataset.selector;
          this.handleFlavorChange(e.target, selector);
        });
      });
  
      // Add to cart
      this.addToCartBtn.addEventListener('click', () => this.handleAddToCart());
    }
  
    updateMainImage(index) {
      this.currentImageIndex = index;
      this.mainImage.src = this.images[index];
      
      // Update thumbnails
      this.thumbnails.forEach((thumb, i) => {
        thumb.classList.toggle('active', i === index);
      });
  
      // Update indicators
      this.indicators.forEach((indicator, i) => {
        indicator.classList.toggle('active', i === index);
      });
    }
  
    navigateGallery(direction) {
      let newIndex = this.currentImageIndex + direction;
      
      if (newIndex < 0) {
        newIndex = this.images.length - 1;
      } else if (newIndex >= this.images.length) {
        newIndex = 0;
      }
      
      this.updateMainImage(newIndex);
    }
  
    togglePurchaseContent() {
      if (this.selectedPurchaseType === 'single') {
        this.singleContent.style.display = 'block';
        this.doubleContent.style.display = 'none';
      } else {
        this.singleContent.style.display = 'none';
        this.doubleContent.style.display = 'block';
      }
    }
  
    handleFlavorChange(radio, selector) {
      // Update active state
      const container = radio.closest('.flavor-options');
      container.querySelectorAll('.flavor-option').forEach(opt => {
        opt.classList.remove('active');
      });
      radio.closest('.flavor-option').classList.add('active');
  
      // Update main image based on flavor
      const imageIndex = parseInt(radio.dataset.imageIndex);
      if (!isNaN(imageIndex)) {
        this.updateMainImage(imageIndex);
      }
  
      // Store selected variant
      if (selector === 'single') {
        this.selectedVariants.single = radio.dataset.variantId;
      } else if (selector === 'double-1') {
        this.selectedVariants.double1 = radio.dataset.variantId;
      } else if (selector === 'double-2') {
        this.selectedVariants.double2 = radio.dataset.variantId;
      }
    }
  
    calculatePricing() {
      const activeRadio = document.querySelector('input[name="purchase-type"]:checked');
      const basePrice = parseFloat(activeRadio.dataset.basePrice);
      
      // Calculate subscription price (25% off)
      const subscriptionPrice = basePrice * 0.75;
      
      // Calculate final price (20% off subscription price)
      const finalPrice = subscriptionPrice * 0.80;
      
      // Calculate original price (before 20% discount)
      const originalPrice = basePrice;
      
      // Update display
      const priceDisplay = document.querySelector(`[data-price-display="${this.selectedPurchaseType}"]`);
      if (priceDisplay) {
        priceDisplay.textContent = `$${finalPrice.toFixed(2)}`;
      }
      
      const originalPriceElem = activeRadio.closest('.option-card').querySelector('.original-price');
      if (originalPriceElem) {
        originalPriceElem.textContent = `$${originalPrice.toFixed(0)}`;
      }
    }
  
    setDefaultSelections() {
      // Set default to single subscription with chocolate
      const defaultFlavorRadio = document.querySelector('input[name="flavor-single"]:checked');
      if (defaultFlavorRadio) {
        this.selectedVariants.single = defaultFlavorRadio.dataset.variantId;
      }
    }
  
    async handleAddToCart() {
      const items = [];
      
      if (this.selectedPurchaseType === 'single') {
        if (!this.selectedVariants.single) {
          alert('Please select a flavor');
          return;
        }
        
        items.push({
          id: this.selectedVariants.single,
          quantity: 1,
          properties: {
            'Subscription Type': 'Single Drink Subscription'
          }
        });
      } else {
        if (!this.selectedVariants.double1 || !this.selectedVariants.double2) {
          alert('Please select both flavors');
          return;
        }
        
        items.push({
          id: this.selectedVariants.double1,
          quantity: 1,
          properties: {
            'Subscription Type': 'Double Drink Subscription',
            'Position': 'Flavor 1'
          }
        });
        
        items.push({
          id: this.selectedVariants.double2,
          quantity: 1,
          properties: {
            'Subscription Type': 'Double Drink Subscription',
            'Position': 'Flavor 2'
          }
        });
      }
  
      try {
        this.addToCartBtn.textContent = 'Adding...';
        this.addToCartBtn.disabled = true;
        
        const response = await fetch('/cart/add.js', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ items })
        });
  
        if (response.ok) {
          const data = await response.json();
          this.addToCartBtn.textContent = 'Added! ✓';
          
          // Redirect to cart or update cart drawer
          setTimeout(() => {
            window.location.href = '/cart';
          }, 500);
        } else {
          throw new Error('Failed to add to cart');
        }
      } catch (error) {
        console.error('Error adding to cart:', error);
        alert('Error adding to cart. Please try again.');
        this.addToCartBtn.textContent = 'Add to Cart';
        this.addToCartBtn.disabled = false;
      }
    }
  }
  
  // Initialize when DOM is ready
  document.addEventListener('DOMContentLoaded', () => {
    new CustomProductPage();
  });
  