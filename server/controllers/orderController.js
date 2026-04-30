import Order from '../models/Order.js';

// @desc    Create new dry cleaning order
// @route   POST /api/orders
// @access  Private
export const createOrder = async (req, res) => {
  const { 
    customer,
    items,
    subtotal,
    gst,
    total,
    dropDate,
    pickupDate,
    notes 
  } = req.body;

  try {
    if (items && items.length === 0) {
      return res.status(400).json({ message: 'No items in the order' });
    }

    // Generate a unique Order ID like FP0001
    const count = await Order.countDocuments();
    const orderId = `FP${String(count + 1).padStart(4, '0')}`;

    const order = new Order({
      orderId,
      customer,
      items,
      subtotal,
      gst,
      total,
      dropDate: dropDate || Date.now(),
      pickupDate,
      notes,
      status: 'RECEIVED' // Default status
    });

    const savedOrder = await order.save();
    res.status(201).json(savedOrder);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private
export const getOrders = async (req, res) => {
  try {
    // Sort by newest first
    const orders = await Order.find({}).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get order by ID
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = async (req, res) => {
  try {
    // Search either by MongoDB _id or custom orderId
    const order = await Order.findOne({ 
      $or: [
        { _id: req.params.id.match(/^[0-9a-fA-F]{24}$/) ? req.params.id : null },
        { orderId: req.params.id }
      ]
    });

    if (order) {
      res.json(order);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private
export const updateOrderStatus = async (req, res) => {
  const { status } = req.body;
  
  try {
    const order = await Order.findById(req.params.id);

    if (order) {
      order.status = status || order.status;
      const updatedOrder = await order.save();
      res.json(updatedOrder);
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete order
// @route   DELETE /api/orders/:id
// @access  Private (Admin/Manager level usually)
export const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (order) {
      res.json({ message: 'Order removed successfully' });
    } else {
      res.status(404).json({ message: 'Order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
