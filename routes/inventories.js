var express = require('express');
var router = express.Router();
let inventoryModel = require('../schemas/inventories')

function parseQuantity(quantity) {
  let quantityNumber = Number(quantity);
  if (!Number.isInteger(quantityNumber) || quantityNumber <= 0) {
    return null;
  }
  return quantityNumber;
}

function validateProductAndQuantity(req, res) {
  let product = req.body.product;
  let quantity = parseQuantity(req.body.quantity);

  if (!product) {
    res.status(400).send({
      message: "product is required"
    });
    return null;
  }

  if (!quantity) {
    res.status(400).send({
      message: "quantity must be a positive integer"
    });
    return null;
  }

  return {
    product,
    quantity
  };
}

router.get('/', async function (req, res, next) {
  let inventories = await inventoryModel.find().populate({
    path: 'product'
  })
  res.send(inventories)
});

router.get('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let inventory = await inventoryModel.findById(id).populate({
      path: 'product'
    })
    if (!inventory) {
      res.status(404).send({
        message: "ID NOT FOUND"
      });
    } else {
      res.send(inventory)
    }
  } catch (error) {
    res.status(404).send({
      message: "ID NOT FOUND"
    });
  }
});

router.post(['/add-stock', '/add_stock'], async function (req, res, next) {
  let payload = validateProductAndQuantity(req, res);
  if (!payload) {
    return;
  }

  try {
    let result = await inventoryModel.findOneAndUpdate(
      {
        product: payload.product
      },
      {
        $inc: {
          stock: payload.quantity
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate({
      path: 'product'
    })

    if (!result) {
      res.status(404).send({
        message: "Inventory NOT FOUND"
      });
    } else {
      res.send(result)
    }
  } catch (error) {
    res.status(400).send(error)
  }
});

router.post(['/remove-stock', '/remove_stock'], async function (req, res, next) {
  let payload = validateProductAndQuantity(req, res);
  if (!payload) {
    return;
  }

  try {
    let result = await inventoryModel.findOneAndUpdate(
      {
        product: payload.product,
        stock: {
          $gte: payload.quantity
        }
      },
      {
        $inc: {
          stock: -payload.quantity
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate({
      path: 'product'
    })

    if (result) {
      res.send(result)
      return;
    }

    let inventory = await inventoryModel.findOne({
      product: payload.product
    })

    if (!inventory) {
      res.status(404).send({
        message: "Inventory NOT FOUND"
      });
    } else {
      res.status(400).send({
        message: "Stock is not enough"
      });
    }
  } catch (error) {
    res.status(400).send(error)
  }
});

router.post('/reservation', async function (req, res, next) {
  let payload = validateProductAndQuantity(req, res);
  if (!payload) {
    return;
  }

  try {
    let result = await inventoryModel.findOneAndUpdate(
      {
        product: payload.product,
        stock: {
          $gte: payload.quantity
        }
      },
      {
        $inc: {
          stock: -payload.quantity,
          reserved: payload.quantity
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate({
      path: 'product'
    })

    if (result) {
      res.send(result)
      return;
    }

    let inventory = await inventoryModel.findOne({
      product: payload.product
    })

    if (!inventory) {
      res.status(404).send({
        message: "Inventory NOT FOUND"
      });
    } else {
      res.status(400).send({
        message: "Stock is not enough"
      });
    }
  } catch (error) {
    res.status(400).send(error)
  }
});

router.post('/sold', async function (req, res, next) {
  let payload = validateProductAndQuantity(req, res);
  if (!payload) {
    return;
  }

  try {
    let result = await inventoryModel.findOneAndUpdate(
      {
        product: payload.product,
        reserved: {
          $gte: payload.quantity
        }
      },
      {
        $inc: {
          reserved: -payload.quantity,
          soldCount: payload.quantity
        }
      },
      {
        new: true,
        runValidators: true
      }
    ).populate({
      path: 'product'
    })

    if (result) {
      res.send(result)
      return;
    }

    let inventory = await inventoryModel.findOne({
      product: payload.product
    })

    if (!inventory) {
      res.status(404).send({
        message: "Inventory NOT FOUND"
      });
    } else {
      res.status(400).send({
        message: "Reserved quantity is not enough"
      });
    }
  } catch (error) {
    res.status(400).send(error)
  }
});

module.exports = router;
