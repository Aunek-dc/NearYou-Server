// const express = require('express');
// const app = express();
// const cors = require('cors');
// require('dotenv').config();
// const port = process.env.PORT || 5000;

// // Middleware
// app.use(cors());
// app.use(express.json());

// const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
// const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@syed.j3oxttd.mongodb.net/?retryWrites=true&w=majority&appName=Syed`;

// // Create a MongoClient with a MongoClientOptions object to set the Stable API version
// const client = new MongoClient(uri, {
//   serverApi: {
//     version: ServerApiVersion.v1,
//     strict: true,
//     deprecationErrors: true,
//   },
// });

// async function run() {
//   try {
//     console.log('Connecting to MongoDB...');
//     await client.connect();
//     console.log('Successfully connected to MongoDB');

//     const db = client.db("Entrepreneur");
//     const productsCollection = db.collection("Products");
//     const usersCollection = db.collection("Users");
//     const cartProductsCollection = db.collection("CartProducts");
//     const entrapreReviews = client.db("Entrepreneur").collection("Reviews");
//     const messagesCollection = client.db("Entrepreneur").collection("Messages");

//     //Messages


// app.post('/sendMessage', async (req, res) => {
//   const { uid, name, email, receiverId, receiverEmail, productId, message } = req.body;

//   try {
//     // Check if uid and userId match
//     if (uid === receiverId) {
//       return res.status(400).json({ error: 'Cannot send message to self.' });
//     }

//     // Insert message into the database
//     const messageData = {
//       sender: { uid, name, email },
//       receiver: { userId: receiverId, email: receiverEmail, productId },
//       message,
//       BusinessMessage: 1,
//       timestamp: new Date(),
//     };

//     await messagesCollection.insertOne(messageData);
//     res.status(200).json({ message: 'Message sent successfully' });
//   } catch (error) {
//     res.status(500).json({ error: 'An error occurred while sending the message' });
//   }
// });
// app.delete('/deleteMessage/:id', async (req, res) => {
//   const { id } = req.params;

//   try {
//     await messagesCollection.deleteOne({ _id: new MongoClient.ObjectId(id) });
//     res.status(200).json({ message: 'Message deleted successfully' });
//   } catch (error) {
//     res.status(500).json({ error: 'An error occurred while deleting the message' });
//   }
// });
// app.get('/messages', async (req, res) => {
//   try {
//     const messages = await messagesCollection.find().toArray();
//     res.status(200).json(messages);
//   } catch (error) {
//     res.status(500).json({ error: 'An error occurred while fetching messages' });
//   }
// });
// Backend endpoint to fetch messages for a specific user
// app.get('/messages/:uid', async (req, res) => {
//   const { uid } = req.params;

//   try {
//     // Find messages where the user is either the sender or the receiver
//     const messages = await messagesCollection.find({
//       $or: [
//         { "sender.uid": uid },
//         { "receiver.userId": uid }
//       ]
//     }).toArray();

//     res.status(200).json(messages);
//   } catch (error) {
//     res.status(500).json({ error: 'An error occurred while fetching messages' });
//   }
// });

const express = require('express');
const app = express();
const cors = require('cors');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();
const SSLCommerzPayment = require('sslcommerz-lts')

const port = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@syed.j3oxttd.mongodb.net/?retryWrites=true&w=majority&appName=Syed`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

const store_id = process.env.Dokan_id
const store_passwd = process.env.Dokan_pass
const is_live = false //true for live, false for sandbox

async function run() {
  try {
    console.log('Connecting to MongoDB...');
    await client.connect();
    console.log('Successfully connected to MongoDB');

    const db = client.db("Entrepreneur");
    const productsCollection = db.collection("Products");
    const usersCollection = db.collection("Users");
    const cartProductsCollection = db.collection("CartProducts");
    const entrapreReviews = db.collection("Reviews");
    const messagesCollection = db.collection("Messages");
    const ordersCollection = db.collection('Orders');

    // Ensure the Messages collection has schema validation
    const messageSchema = {
      bsonType: "object",
      required: ["messageId", "senderId", "receiverId", "content", "timestamp", "read"],
      properties: {
        messageId: { bsonType: "string" },
        senderId: { bsonType: "string" },
        receiverId: { bsonType: "string" },
        content: { bsonType: "string" },
        timestamp: { bsonType: "date" },
        read: { bsonType: "bool" }
      }
    };

    await db.command({
      collMod: "Messages",
      validator: { $jsonSchema: messageSchema },
      validationLevel: "strict",
      validationAction: "error"
    }).catch(async error => {
      if (error.codeName === 'NamespaceNotFound') {
        await db.createCollection("Messages", {
          validator: { $jsonSchema: messageSchema }
        });
      }
    });

    console.log("Messages collection is ready with schema validation");

    // Function to send a message
    async function sendMessage(senderId, productId, content) {
      const product = await cartProductsCollection.findOne({ id: productId });

      if (!product) {
        throw new Error("Product not found");
      }

      const message = {
        messageId: uuidv4(),
        senderId,
        receiverId: product.userId,
        content,
        timestamp: new Date(),
        read: false
      };

      await messagesCollection.insertOne(message);
      console.log("Message sent successfully");
    }

    // Function to retrieve all messages for a specific user (as receiver)
    // async function getMessagesForUser(userId) {
    //   const messages = await messagesCollection.find({ receiverId: userId }).toArray();
    //   return messages;
    // }

    // Function to retrieve messages between two users
    // async function getMessagesBetweenUsers(userId1, userId2) {
    //   const messages = await messagesCollection.find({
    //     $or: [
    //       { senderId: userId1, receiverId: userId2 },
    //       { senderId: userId2, receiverId: userId1 }
    //     ]
    //   }).toArray();
    //   return messages;
    // }

    // API routes
    // app.post('/sendMessage', async (req, res) => {
    //   const { senderId, productId, content } = req.body;
    //   try {
    //     await sendMessage(senderId, productId, content);
    //     res.status(200).send({ message: "Message sent successfully" });
    //   } catch (error) {
    //     res.status(500).send({ error: error.message });
    //   }
    // });

    // app.get('/getMessagesForUser/:userId', async (req, res) => {
    //   const { userId } = req.params;
    //   try {
    //     const messages = await getMessagesForUser(userId);
    //     res.status(200).send(messages);
    //   } catch (error) {
    //     res.status(500).send({ error: error.message });
    //   }
    // });

    app.post('/sendMessage', async (req, res) => {
      const { senderId, receiverId, content } = req.body;

      try {
        const result = await db.collection('Messages').insertOne({
          senderId,
          receiverId,
          content,
          timestamp: new Date()
        });

        res.status(201).json({ message: 'Message sent successfully', messageId: result.insertedId });
      } catch (error) {
        console.error('Error sending message:', error);
        res.status(500).json({ error: 'Error sending message' });
      }
    });

    // app.get('/messages', async (req, res) => {
    //   try {
    //     const userId = req.query.userId; // Get user ID from query params
    //     const messages = await messagesCollection.find({
    //       $or: [{ senderId: userId }, { receiverId: userId }],
    //     }).sort({ timestamp: -1 });

    //     res.json(messages);
    //   } catch (error) {
    //     console.error('Error fetching messages:', error);
    //     res.status(500).json({ error: 'Failed to fetch messages' });
    //   }
    // });

    // Endpoint to get messages for a user
    // app.get('/getMessagesForUser/:userId', async (req, res) => {
    //   const userId = req.params.userId;  
    //   try {
    //     const messages = await db.collection('Messages').find({ receiverId: userId }).toArray();
    //     res.status(200).json(messages);
    //   } catch (error) {
    //     console.error('Error fetching messages:', error);
    //     res.status(500).json({ error: 'Error fetching messages' });
    //   }
    // });

    // app.get('/getMessagesBetweenUsers', async (req, res) => {
    //   const { userId1, userId2 } = req.query;
    //   try {
    //     const messages = await getMessagesBetweenUsers(userId1, userId2);
    //     res.status(200).send(messages);
    //   } catch (error) {
    //     res.status(500).send({ error: error.message });
    //   }
    // });

    // Update to get messages where the user is either the sender or receiver

    app.get('/getMessagesForUser/:userId', async (req, res) => {
      const userId = req.params.userId;
      try {
        const messages = await db.collection('Messages').find({
          $or: [
            { senderId: userId },
            { receiverId: userId }
          ]
        }).toArray();
        res.status(200).json(messages);
      } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).json({ error: 'Error fetching messages' });
      }
    });

    // Function to get messages between two specific users
    const getMessagesBetweenUsers = async (userId1, userId2) => {
      return await db.collection('Messages').find({
        $or: [
          { senderId: userId1, receiverId: userId2 },
          { senderId: userId2, receiverId: userId1 }
        ]
      }).toArray();
    };

    // Endpoint to get messages between two specific users
    app.get('/getMessagesBetweenUsers', async (req, res) => {
      const { userId1, userId2 } = req.query;
      try {
        const messages = await getMessagesBetweenUsers(userId1, userId2);
        res.status(200).send(messages);
      } catch (error) {
        console.error('Error fetching messages:', error);
        res.status(500).send({ error: error.message });
      }
    });



    // Reviews
    app.get('/reviews', async (req, res) => {
      const result = await entrapreReviews.find().toArray();
      res.send(result);
    });

    // User Endpoints
    app.post('/users', async (req, res) => {
      try {
        const user = req.body;
        if (!user.email || !user.userId) {
          return res.status(400).send({ message: 'Email and User ID are required' });
        }
        const existingUser = await usersCollection.findOne({ email: user.email });
        if (existingUser) {
          return res.status(409).send({ message: 'Email already in use' });
        }
        user.haveBusiness = false; // Set default value for haveBusiness
        const result = await usersCollection.insertOne(user);
        res.status(201).send(result);
      } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.get('/users', async (req, res) => {
      try {
        const result = await usersCollection.find().toArray();
        res.send(result);
      } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.get('/users/:uid', async (req, res) => {
      try {
        const uid = req.params.uid;
        const query = { userId: uid };
        const result = await usersCollection.findOne(query);
        if (!result) {
          return res.status(404).send({ message: 'User not found' });
        }
        res.send(result);
      } catch (error) {
        console.error('Error fetching user:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.put('/users/:uid', async (req, res) => {
      try {
        const uid = req.params.uid;
        const updateUser = req.body;
        const query = { userId: uid };
        const options = { returnOriginal: false };
        const result = await usersCollection.findOneAndUpdate(query, { $set: updateUser }, options);
        if (result.value) {
          res.status(200).send(result.value);
        } else {
          res.status(404).send({ message: 'User not found' });
        }
      } catch (error) {
        console.error('Error updating user:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Endpoint to update the business profile for a user
    app.put('/users/:uid/business', async (req, res) => {
      try {
        const uid = req.params.uid;
        const businessDetails = req.body;

        if (!businessDetails.businessName || !businessDetails.businessEmail || !businessDetails.businessPhone || !businessDetails.businessAddress || !businessDetails.businessDescription) {
          return res.status(400).send({ message: 'All business details are required' });
        }

        const query = { userId: uid };
        const update = {
          $set: {
            businessProfile: businessDetails,
            haveBusiness: true // Set the flag to true when business profile is updated
          }
        };
        const options = { returnOriginal: false };
        const result = await usersCollection.findOneAndUpdate(query, update, options);

        if (result.value) {
          res.status(200).send(result.value);
        } else {
          res.status(404).send({ message: 'User not found' });
        }
      } catch (error) {
        console.error('Error updating business profile:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Endpoint to delete the business profile for a user
    app.delete('/users/:uid/business', async (req, res) => {
      try {
        const uid = req.params.uid;
        const query = { userId: uid };
        const update = {
          $unset: {
            businessProfile: ""
          },
          $set: {
            haveBusiness: false // Set the flag to false when business profile is deleted
          }
        };
        const options = { returnOriginal: false };
        const result = await usersCollection.findOneAndUpdate(query, update, options);

        if (result.value) {
          res.status(200).send(result.value);
        } else {
          res.status(404).send({ message: 'User not found' });
        }
      } catch (error) {
        console.error('Error deleting business profile:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Products Endpoints
    // app.post('/products', async (req, res) => {
    //   try {
    //     const product = req.body;
    //     if (!product.businessName || !product.userId) {
    //       return res.status(400).send({ message: 'Business Name and User ID are required' });
    //     }
    //     const result = await productsCollection.insertOne(product);

    //     // Update the user's haveBusiness field to true
    //     await usersCollection.updateOne({ userId: product.userId }, { $set: { haveBusiness: true } });

    //     res.status(201).send(result);
    //   } catch (error) {
    //     console.error('Error creating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });

    // app.post('/products', async (req, res) => {
    //   try {
    //     const product = req.body;
    //     console.log('Received product data:', product);  // Log received data

    //     // Validate the required fields
    //     if (!product.businessName || !product.userId) {
    //       return res.status(400).send({ message: 'Business Name and User ID are required' });
    //     }

    //     const result = await productsCollection.insertOne(product);

    //     // Update the user's haveBusiness field to true
    //     await usersCollection.updateOne({ userId: product.userId }, { $set: { haveBusiness: true } });

    //     res.status(201).send(result);
    //   } catch (error) {
    //     console.error('Error creating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });
    //   app.post('/products', async (req, res) => {
    //     try {
    //       const product = req.body;
    //       console.log('Received product data:', product);  // Log received data

    //       // Validate the required fields
    //       if (!product.businessName) {
    //         console.error('Error: Business Name is required');
    //         return res.status(400).send({ message: 'Business Name is required' });
    //       }
    //       if (!product.userId) {
    //         console.error('Error: User ID is required');
    //         return res.status(400).send({ message: 'User ID is required' });
    //       }

    //       const result = await productsCollection.insertOne(product);

    //       // Update the user's haveBusiness field to true
    //       await usersCollection.updateOne({ userId: product.userId }, { $set: { haveBusiness: true } });

    //       res.status(201).send(result);
    //     } catch (error) {
    //       console.error('Error creating product:', error);
    //       res.status(500).send({ message: 'Internal Server Error' });
    //     }
    //   });



    //   app.get('/products', async (req, res) => {
    //     try {
    //       const query = req.query.userId ? { userId: req.query.userId } : {};
    //       const result = await productsCollection.find(query).toArray();
    //       res.send(result);
    //     } catch (error) {
    //       console.error('Error fetching products:', error);
    //       res.status(500).send({ message: 'Internal Server Error' });
    //     }
    //   });

    //   app.get('/products/:id', async (req, res) => {
    //     try {
    //       const id = req.params.id;
    //       if (!ObjectId.isValid(id)) {
    //         return res.status(400).send({ message: 'Invalid product ID' });
    //       }
    //       const query = { _id: new ObjectId(id) };
    //       const result = await productsCollection.findOne(query);
    //       if (!result) {
    //         return res.status(404).send({ message: 'Product not found' });
    //       }
    //       res.send(result);
    //     } catch (error) {
    //       console.error('Error fetching product:', error);
    //       res.status(500).send({ message: 'Internal Server Error' });
    //     }
    //   });

    //   // app.put('/products/:id', async (req, res) => {
    //   //   try {
    //   //     const id = req.params.id;
    //   //     const updatedProduct = req.body;

    //   //     if (!ObjectId.isValid(id)) {
    //   //       return res.status(400).send({ message: 'Invalid product ID' });
    //   //     }

    //   //     const query = { _id: new ObjectId(id) };
    //   //     const options = { returnOriginal: false }; // Return the updated document
    //   //     const result = await productsCollection.findOneAndUpdate(query, { $set: updatedProduct }, options);

    //   //     console.log('MongoDB findOneAndUpdate result:', result); // Log the entire result object

    //   //     if (result && result.value) {
    //   //       // Update the user's haveBusiness field to true
    //   //       await usersCollection.updateOne({ userId: updatedProduct.userId }, { $set: { haveBusiness: true } });

    //   //       res.status(200).send(result.value);
    //   //     } else {
    //   //       res.status(404).send({ message: 'Product not found' });
    //   //     }
    //   //   } catch (error) {
    //   //     console.error('Error updating product:', error);
    //   //     res.status(500).send({ message: 'Internal Server Error' });
    //   //   }
    //   // });

    //   // app.put('/products/:id', async (req, res) => {
    //   //   try {
    //   //     const productId = req.params.id;
    //   //     const updateProduct = req.body;
    //   //     const result = await productsCollection.updateOne(
    //   //       { _id: new ObjectId(productId) },
    //   //       { $set: updateProduct }
    //   //     );
    //   //     if (result.matchedCount === 0) {
    //   //       return res.status(404).send({ message: 'Product not found' });
    //   //     }
    //   //     res.send(result);
    //   //   } catch (error) {
    //   //     res.status(500).send({ message: 'Internal Server Error' });
    //   //   }
    //   // });

    //   // app.put('/products/:id', async (req, res) => {
    //   //   try {
    //   //     const productId = req.params.id; // This should be a string
    //   //     const updateProduct = req.body;

    //   //     // Convert the string ID to ObjectId
    //   //     const objectId = new ObjectId(productId);

    //   //     const result = await productsCollection.updateOne(
    //   //       { _id: objectId },
    //   //       { $set: updateProduct }
    //   //     );

    //   //     if (result.matchedCount === 0) {
    //   //       return res.status(404).send({ message: 'Product not found' });
    //   //     }
    //   //     res.send(result);
    //   //   } catch (error) {
    //   //     res.status(500).send({ message: 'Internal Server Error' });
    //   //   }
    //   // });

    //   // const { ObjectId } = require('mongodb'); // Ensure you have imported ObjectId

    //   // app.put('/products/:id', async (req, res) => {
    //   //   try {
    //   //     const productId = req.params.id; // This should be a string
    //   //     const updateProduct = req.body;

    //   //     // Convert the string ID to ObjectId
    //   //     const objectId = new ObjectId(productId);

    //   //     // Fetch existing products for the given owner_id to determine the highest suffix
    //   //     const owner_id = updateProduct.owner_id || 'ownerId-01'; // Default owner_id if not provided
    //   //     const ownerProducts = await productsCollection.find({ 'products.owner_id': owner_id }).toArray();

    //   //     // Determine the highest suffix
    //   //     let maxSuffix = 0;
    //   //     ownerProducts.forEach(doc => {
    //   //       doc.products.forEach(product => {
    //   //         if (product.owner_id === owner_id) {
    //   //           const parts = product.id.split('-');
    //   //           const suffix = parseInt(parts[1], 10);
    //   //           if (suffix > maxSuffix) {
    //   //             maxSuffix = suffix;
    //   //           }
    //   //         }
    //   //       });
    //   //     });

    //   //     // Increment the suffix to create a new product id
    //   //     const newSuffix = (maxSuffix + 1).toString().padStart(2, '0');
    //   //     const newProductId = `${owner_id}-${newSuffix}`;

    //   //     // Create a new product object with required fields
    //   //     const newProduct = {
    //   //       id: newProductId,
    //   //       owner_id: owner_id,
    //   //       product_name: updateProduct.product_name,
    //   //       price: updateProduct.price,
    //   //       category: updateProduct.category,
    //   //       quantity: updateProduct.quantity,
    //   //       popular: updateProduct.popular || false,
    //   //       image: updateProduct.image,
    //   //       availability: updateProduct.quantity > 0,
    //   //       details: updateProduct.details,
    //   //       isDeleted: updateProduct.isDeleted || false
    //   //     };

    //   //     const result = await productsCollection.updateOne(
    //   //       { _id: objectId },
    //   //       {
    //   //         $set: updateProduct,
    //   //         $push: { products: newProduct }
    //   //       }
    //   //     );

    //   //     if (result.matchedCount === 0) {
    //   //       return res.status(404).send({ message: 'Product not found' });
    //   //     }
    //   //     res.send(result);
    //   //   } catch (error) {
    //   //     res.status(500).send({ message: 'Internal Server Error' });
    //   //   }
    //   // });

    //   // app.put('/products/:id', async (req, res) => {
    //   //   try {
    //   //     const productId = req.params.id;
    //   //     const updateProduct = req.body;

    //   //     const objectId = new ObjectId(productId);

    //   //     const owner_id = updateProduct.owner_id || 'ownerId-01';
    //   //     const ownerProducts = await productsCollection.find({ 'products.owner_id': owner_id }).toArray();

    //   //     let maxSuffix = 0;
    //   //     ownerProducts.forEach(doc => {
    //   //       doc.products.forEach(product => {
    //   //         if (product.owner_id === owner_id) {
    //   //           const parts = product.id.split('-');
    //   //           const suffix = parseInt(parts[1], 10);
    //   //           if (suffix > maxSuffix) {
    //   //             maxSuffix = suffix;
    //   //           }
    //   //         }
    //   //       });
    //   //     });

    //   //     const newSuffix = (maxSuffix + 1).toString().padStart(2, '0');
    //   //     const newProductId = `${owner_id}-${newSuffix}`;

    //   //     const newProduct = {
    //   //       id: newProductId,
    //   //       owner_id: owner_id,
    //   //       product_name: updateProduct.product_name,
    //   //       price: updateProduct.price,
    //   //       category: updateProduct.category,
    //   //       quantity: updateProduct.quantity,
    //   //       popular: updateProduct.popular || false,
    //   //       image: updateProduct.image,
    //   //       availability: updateProduct.quantity > 0,
    //   //       details: updateProduct.details,
    //   //       isDeleted: updateProduct.isDeleted || false
    //   //     };

    //   //     const result = await productsCollection.updateOne(
    //   //       { _id: objectId },
    //   //       {
    //   //         $set: updateProduct,
    //   //         $push: { products: newProduct }
    //   //       }
    //   //     );

    //   //     if (result.matchedCount === 0) {
    //   //       return res.status(404).send({ message: 'Product not found' });
    //   //     }
    //   //     res.send(result);
    //   //   } catch (error) {
    //   //     res.status(500).send({ message: 'Internal Server Error' });
    //   //   }
    //   // });
    //   app.put('/products/:id', async (req, res) => {
    //     try {
    //         const productId = req.params.id;
    //         const updateProduct = req.body;

    //         const objectId = new ObjectId(productId);

    //         const owner_id = updateProduct.owner_id || 'ownerId-01';
    //         const ownerProducts = await productsCollection.find({ owner_id: owner_id }).toArray();

    //         let maxSuffix = 0;
    //         ownerProducts.forEach(product => {
    //             const parts = product.id.split('-');
    //             const suffix = parseInt(parts[1], 10);
    //             if (suffix > maxSuffix) {
    //                 maxSuffix = suffix;
    //             }
    //         });

    //         const newSuffix = (maxSuffix + 1).toString().padStart(2, '0');
    //         const newProductId = `${owner_id}-${newSuffix}`;

    //         const updatedProduct = {
    //             id: newProductId,
    //             owner_id: owner_id,
    //             product_name: updateProduct.product_name,
    //             price: updateProduct.price,
    //             category: updateProduct.category,
    //             quantity: updateProduct.quantity,
    //             popular: updateProduct.popular || false,
    //             image: updateProduct.image,
    //             availability: updateProduct.quantity > 0,
    //             details: updateProduct.details,
    //             isDeleted: updateProduct.isDeleted || false
    //         };

    //         const result = await productsCollection.updateOne(
    //             // { _id: objectId },
    //             // { $set: updatedProduct }
    //             { _id: objectId },
    //         {
    //           $set: updateProduct,
    //           $push: { products: newProduct }
    //         }
    //         );

    //         if (result.matchedCount === 0) {
    //             return res.status(404).send({ message: 'Product not found' });
    //         }
    //         res.send(result);
    //     } catch (error) {
    //         console.error('Error updating product:', error);
    //         res.status(500).send({ message: 'Internal Server Error' });
    //     }
    // });

    //   app.delete('/products/:id', async (req, res) => {
    //     try {
    //       const id = req.params.id;
    //       if (!ObjectId.isValid(id)) {
    //         return res.status(400).send({ message: 'Invalid product ID' });
    //       }
    //       const query = { _id: new ObjectId(id) };
    //       const result = await productsCollection.deleteOne(query);
    //       if (result.deletedCount === 1) {
    //         res.send({ message: 'Product deleted successfully' });
    //       } else {
    //         res.status(404).send({ message: 'Product not found' });
    //       }
    //     } catch (error) {
    //       console.error('Error deleting product:', error);
    //       res.status(500).send({ message: 'Internal Server Error' });
    //     }
    //   });

    // v-2(Products)
    app.post('/products', async (req, res) => {
      try {
        const product = req.body;
        console.log('Received product data:', product);  // Log received data

        // Validate the required fields
        if (!product.businessName) {
          console.error('Error: Business Name is required');
          return res.status(400).send({ message: 'Business Name is required' });
        }
        if (!product.userId) {
          console.error('Error: User ID is required');
          return res.status(400).send({ message: 'User ID is required' });
        }

        const result = await productsCollection.insertOne(product);

        // Update the user's haveBusiness field to true
        await usersCollection.updateOne({ userId: product.userId }, { $set: { haveBusiness: true } });

        res.status(201).send(result);
      } catch (error) {
        console.error('Error creating product:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // app.post('/addproducts', async (req, res) => {
    //   try {
    //     const { owner_id, product_name, price, category, quantity, popular, image, details } = req.body;
    //     console.log('Received product data:', req.body);  // Log received data

    //     // Validate required fields for adding a product
    //     if (!owner_id) {
    //       console.error('Error: Owner ID is required');
    //       return res.status(400).send({ message: 'Owner ID is required' });
    //     }
    //     if (!product_name) {
    //       console.error('Error: Product Name is required');
    //       return res.status(400).send({ message: 'Product Name is required' });
    //     }

    //     // Create the product object
    //     const newProduct = {
    //       id: `${owner_id}-${Date.now()}`, // Example ID generation using owner_id and timestamp
    //       owner_id,
    //       product_name,
    //       price: parseFloat(price),
    //       category,
    //       quantity: parseInt(quantity),
    //       popular,
    //       image,
    //       availability: true, // Assuming default availability
    //       details
    //     };

    //     // Add the new product to the products collection
    //     const result = await productsCollection.insertOne(newProduct);

    //     res.status(201).send({ message: 'Product added successfully', product: newProduct });
    //   } catch (error) {
    //     console.error('Error adding product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });
    // Add a new product
    // app.post('/addproducts', async (req, res) => {
    //   console.log('Received POST request to /addproducts');
    //   try {
    //     const { owner_id, product_name, price, category, quantity, popular, image, details } = req.body;
    //     console.log('Received product data:', req.body); // Log received data

    //     // Validate required fields for adding a product
    //     if (!owner_id) {
    //       console.error('Error: Owner ID is required');
    //       return res.status(400).send({ message: 'Owner ID is required' });
    //     }
    //     if (!product_name) {
    //       console.error('Error: Product Name is required');
    //       return res.status(400).send({ message: 'Product Name is required' });
    //     }

    //     // Generate a unique ID for the new product (example using timestamp)
    //     const productId = `${owner_id}-${Date.now()}`;

    //     // Create the new product object
    //     const newProduct = {
    //       id: productId,
    //       owner_id,
    //       product_name,
    //       price: parseFloat(price),
    //       category,
    //       quantity: parseInt(quantity),
    //       popular,
    //       image,
    //       availability: true, // Assuming default availability
    //       details
    //     };

    //     // Assuming you have a way to fetch the existing business profile
    //     // and update the products array with the new product
    //     const businessProfile = await productsCollection.findOne({ owner_id });

    //     if (!businessProfile) {
    //       console.error('Error: Business profile not found');
    //       return res.status(404).send({ message: 'Business profile not found' });
    //     }

    //     // Update the products array in the business profile
    //     businessProfile.products.push(newProduct);

    //     // Update the business profile with the new product added
    //     const updateResult = await productsCollection.updateOne(
    //       { owner_id },
    //       { $set: { products: businessProfile.products } }
    //     );

    //     if (updateResult.matchedCount === 0) {
    //       console.error('Error: Failed to update business profile');
    //       return res.status(500).send({ message: 'Failed to update business profile' });
    //     }

    //     res.status(201).send({ message: 'Product added successfully', product: newProduct });
    //   } catch (error) {
    //     console.error('Error adding product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });
    // Add a new product
    // Add a new product

    // app.post('/addproducts', async (req, res) => {
    //   console.log('Received POST request to /addproducts');
    //   try {
    //     const { userId, product_name, price, category, quantity, popular, image, details } = req.body;
    //     console.log('Received product data:', req.body); // Log received data

    //     // Validate required fields for adding a product
    //     if (!userId) {
    //       console.error('Error: Owner ID is required');
    //       return res.status(400).send({ message: 'Owner ID is required' });
    //     }
    //     if (!product_name) {
    //       console.error('Error: Product Name is required');
    //       return res.status(400).send({ message: 'Product Name is required' });
    //     }

    //     // Generate a unique ID for the new product (example using timestamp)
    //     const productId = `${userId}-${Date.now()}`;

    //     // Create the new product object
    //     const newProduct = {
    //       id: productId,
    //       userId,
    //       product_name,
    //       price: parseFloat(price),
    //       category,
    //       quantity: parseInt(quantity),
    //       popular,
    //       image,
    //       availability: true, // Assuming default availability
    //       details
    //     };

    //     // Fetch the existing business profile from the collection
    //     const businessProfile = await productsCollection.findOne({ userId });

    //     if (!businessProfile) {
    //       console.error('Error: Business profile not found');
    //       return res.status(404).send({ message: 'Business profile not found' });
    //     }

    //     // Update the products array in the business profile
    //     const updatedProducts = [...businessProfile.products, newProduct];

    //     // Update the business profile with the new product added
    //     const updateResult = await productsCollection.updateOne(
    //       { userId },
    //       { $set: { products: updatedProducts } }
    //     );

    //     if (updateResult.matchedCount === 0) {
    //       console.error('Error: Failed to update business profile');
    //       return res.status(500).send({ message: 'Failed to update business profile' });
    //     }

    //     res.status(201).send({ message: 'Product added successfully', product: newProduct });
    //   } catch (error) {
    //     console.error('Error adding product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });

    // app.post('/addproducts', async (req, res) => {
    //   console.log('Received POST request to /addproducts');
    //   try {
    //     const { userId, product_name, price, category, quantity, popular, image, details } = req.body;
    //     console.log('Received product data:', req.body); // Log received data

    //     // Validate required fields for adding a product
    //     if (!userId) {
    //       console.error('Error: User ID is required');
    //       return res.status(400).send({ message: 'User ID is required' });
    //     }
    //     if (!product_name) {
    //       console.error('Error: Product Name is required');
    //       return res.status(400).send({ message: 'Product Name is required' });
    //     }

    //     // Generate a unique ID for the new product (example using timestamp)
    //     const productId = `${userId}-${Date.now()}`;

    //     // Create the new product object
    //     const newProduct = {
    //       id: productId,
    //       userId,
    //       product_name,
    //       price: parseFloat(price),
    //       category,
    //       quantity: parseInt(quantity),
    //       popular,
    //       image,
    //       availability: true, // Assuming default availability
    //       details
    //     };
    //     console.log('New product object created:', newProduct);

    //     // Fetch the existing business profile from the collection
    //     const businessProfile = await productsCollection.findOne({ userId });
    //     console.log('Fetched business profile:', businessProfile);

    //     if (!businessProfile) {
    //       console.error('Error: Business profile not found for userId:', userId);
    //       return res.status(404).send({ message: 'Business profile not found' });
    //     }

    //     // Update the products array in the business profile
    //     const updatedProducts = [...businessProfile.products, newProduct];
    //     console.log('Updated products array:', updatedProducts);

    //     // Update the business profile with the new product added
    //     const updateResult = await productsCollection.updateOne(
    //       { userId },
    //       { $set: { products: updatedProducts } }
    //     );
    //     console.log('Update result:', updateResult);

    //     if (updateResult.matchedCount === 0) {
    //       console.error('Error: Failed to update business profile for userId:', userId);
    //       return res.status(500).send({ message: 'Failed to update business profile' });
    //     }

    //     res.status(201).send({ message: 'Product added successfully', product: newProduct });
    //   } catch (error) {
    //     console.error('Error adding product:', error);
    //     res.status(500).send({ message: 'Internal Server Error', error: error.message });
    //   }
    // });

    app.post('/addproducts', async (req, res) => {
      console.log('Received POST request to /addproducts');
      try {
        const { userId, product_name, price, category, quantity, popular, image, details } = req.body;
        console.log('Received product data:', req.body); // Log received data

        // Validate required fields for adding a product
        if (!userId) {
          console.error('Error: User ID is required');
          return res.status(400).send({ message: 'User ID is required' });
        }
        if (!product_name) {
          console.error('Error: Product Name is required');
          return res.status(400).send({ message: 'Product Name is required' });
        }

        // Generate a unique ID for the new product (example using timestamp)
        const productId = `${userId}-${Date.now()}`;

        // Create the new product object
        const newProduct = {
          id: productId,
          userId,
          product_name,
          price: parseFloat(price),
          category,
          quantity: parseInt(quantity),
          popular,
          image,
          availability: true, // Assuming default availability
          details
        };
        console.log('New product object created:', newProduct);

        // Fetch the existing business profile from the collection
        const businessProfile = await productsCollection.findOne({ userId });
        console.log('Fetched business profile:', businessProfile);

        if (!businessProfile) {
          console.error('Error: Business profile not found for userId:', userId);
          return res.status(404).send({ message: 'Business profile not found' });
        }

        // Initialize products array if it doesn't exist
        if (!Array.isArray(businessProfile.products)) {
          console.warn('Warning: products field is not an array, initializing as an empty array');
          businessProfile.products = [];
        }

        // Update the products array in the business profile
        const updatedProducts = [...businessProfile.products, newProduct];
        console.log('Updated products array:', updatedProducts);

        // Update the business profile with the new product added
        const updateResult = await productsCollection.updateOne(
          { userId },
          { $set: { products: updatedProducts } }
        );
        console.log('Update result:', updateResult);

        if (updateResult.matchedCount === 0) {
          console.error('Error: Failed to update business profile for userId:', userId);
          return res.status(500).send({ message: 'Failed to update business profile' });
        }

        res.status(201).send({ message: 'Product added successfully', product: newProduct });
      } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).send({ message: 'Internal Server Error', error: error.message });
      }
    });

    app.put('/products', async (req, res) => {
      try {
        const newProduct = req.body;
        console.log('Received product data:', newProduct); // Log received data

        // Validate the required fields
        if (!newProduct.userId || !newProduct.product_name || !newProduct.price || !newProduct.category || !newProduct.quantity || !newProduct.image || !newProduct.details) {
          console.error('Error: Missing required fields');
          return res.status(400).send({ message: 'All fields are required' });
        }

        const result = await productsCollection.insertOne(newProduct);
        res.status(201).send(result);
      } catch (error) {
        console.error('Error adding product:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Get all products or products by user ID
    app.get('/products', async (req, res) => {
      try {
        const query = req.query.userId ? { userId: req.query.userId } : {};
        const result = await productsCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Get product by ID
    app.get('/products/:id', async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ message: 'Invalid product ID' });
        }
        const query = { _id: new ObjectId(id) };
        const result = await productsCollection.findOne(query);
        if (!result) {
          return res.status(404).send({ message: 'Product not found' });
        }
        res.send(result);
      } catch (error) {
        console.error('Error fetching product:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Update a product
    // app.put('/products/:id', async (req, res) => {
    //   try {
    //     const productId = req.params.id;
    //     const updateProduct = req.body;
    //     const objectId = new ObjectId(productId);

    //     const userId = updateProduct.userId || 'ownerId-01';
    //     const ownerProducts = await productsCollection.find({ userId: userId }).toArray();

    //     let maxSuffix = 0;
    //     ownerProducts.forEach(product => {
    //       const parts = product.id.split('-');
    //       const suffix = parseInt(parts[1], 10);
    //       if (suffix > maxSuffix) {
    //         maxSuffix = suffix;
    //       }
    //     });

    //     const newSuffix = (maxSuffix + 1).toString().padStart(2, '0');
    //     const newProductId = `${userId}-${newSuffix}`;

    //     const updatedProduct = {
    //       id: newProductId,
    //       userId: userId,
    //       product_name: updateProduct.product_name,
    //       price: updateProduct.price,
    //       category: updateProduct.category,
    //       quantity: updateProduct.quantity,
    //       popular: updateProduct.popular || false,
    //       image: updateProduct.image,
    //       availability: updateProduct.quantity > 0,
    //       details: updateProduct.details,
    //       isDeleted: updateProduct.isDeleted || false
    //     };

    //     const result = await productsCollection.updateOne(
    //       { _id: objectId },
    //       {
    //         $set: updateProduct,
    //         $push: { products: updatedProduct }
    //       }
    //     );

    //     if (result.matchedCount === 0) {
    //       return res.status(404).send({ message: 'Product not found' });
    //     }
    //     res.send(result);
    //   } catch (error) {
    //     console.error('Error updating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });

    // app.put('/products/:id', async (req, res) => {
    //   try {
    //     const productId = req.params.id;
    //     const updateProduct = req.body;
    //     const objectId = new ObjectId(productId);

    //     const updatedProduct = {
    //       userId: updateProduct.userId || 'ownerId-01',
    //       product_name: updateProduct.product_name,
    //       price: updateProduct.price,
    //       category: updateProduct.category,
    //       quantity: updateProduct.quantity,
    //       popular: updateProduct.popular || false,
    //       image: updateProduct.image,
    //       availability: updateProduct.quantity > 0,
    //       details: updateProduct.details,
    //       isDeleted: updateProduct.isDeleted || false
    //     };

    //     const result = await productsCollection.updateOne(
    //       { _id: objectId },
    //       { $set: updatedProduct }
    //     );

    //     if (result.matchedCount === 0) {
    //       return res.status(404).send({ message: 'Product not found' });
    //     }
    //     res.send(result);
    //   } catch (error) {
    //     console.error('Error updating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });

    // app.put('/products/:id', async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const updatedProduct = req.body;

    //     if (!ObjectId.isValid(id)) {
    //       return res.status(400).send({ message: 'Invalid product ID' });
    //     }

    //     const query = { _id: new ObjectId(id) };
    //     const options = { returnOriginal: false }; // Return the updated document
    //     const result = await productsCollection.findOneAndUpdate(query, { $set: updatedProduct }, options);

    //     console.log('MongoDB findOneAndUpdate result:', result); // Log the entire result object

    //     if (result && result.value) {
    //       // Update the user's haveBusiness field to true
    //       await usersCollection.updateOne({ userId: updatedProduct.userId }, { $set: { haveBusiness: true } });

    //       res.status(200).send(result.value);
    //     } else {
    //       res.status(404).send({ message: 'Product not found' });
    //     }
    //   } catch (error) {
    //     console.error('Error updating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });
    // app.put('/products/:id', async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const updatedProduct = req.body;

    //     if (!ObjectId.isValid(id)) {
    //       return res.status(400).send({ message: 'Invalid product ID' });
    //     }

    //     const query = { _id: new ObjectId(id) };
    //     const options = { returnOriginal: false }; // Return the updated document
    //     const result = await productsCollection.findOneAndUpdate(query, { $set: updatedProduct }, options);

    //     console.log('MongoDB findOneAndUpdate result:', result); // Log the entire result object

    //     if (result && result.value) {
    //       // Update the user's haveBusiness field to true
    //       await usersCollection.updateOne({ userId: updatedProduct.userId }, { $set: { haveBusiness: true } });

    //       res.status(200).send(result.value);
    //     } else {
    //       res.status(404).send({ message: 'Product not found' });
    //     }
    //   } catch (error) {
    //     console.error('Error updating product:', error);
    //     res.status(500).send({ message: 'Internal Server Error' });
    //   }
    // });

    app.put('/products/:id', async (req, res) => {
      try {
        const productId = req.params.id;
        const updateProduct = req.body;
        const objectId = new ObjectId(productId);

        const updatedProduct = {
          userId: updateProduct.userId,
          businessName: updateProduct.businessName,
          ownerName: updateProduct.ownerName,
          ownerProfilePicture: updateProduct.ownerProfilePicture,
          businessLogo: updateProduct.businessLogo,
          businessEmail: updateProduct.businessEmail,
          businessPhone: updateProduct.businessPhone,
          businessAddress: updateProduct.businessAddress,
          businessDescription: updateProduct.businessDescription,
          latitude: updateProduct.latitude,
          longitude: updateProduct.longitude,
          isBusinessProfileDone: updateProduct.isBusinessProfileDone,
        };

        const result = await productsCollection.updateOne(
          { _id: objectId },
          { $set: updatedProduct }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({ message: 'Product not found' });
        }
        res.send(result);
      } catch (error) {
        console.error('Error updating product:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });
    // Delete a product
    app.delete('/products/:id', async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
          return res.status(400).send({ message: 'Invalid product ID' });
        }
        const query = { _id: new ObjectId(id) };
        const result = await productsCollection.deleteOne(query);
        if (result.deletedCount === 1) {
          res.send({ message: 'Product deleted successfully' });
        } else {
          res.status(404).send({ message: 'Product not found' });
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Cart Endpoints

    app.post('/cart', async (req, res) => {
      try {
        const cartItem = req.body;
        const result = await cartProductsCollection.insertOne(cartItem);
        res.status(201).send(result);
      } catch (error) {
        console.error('Error adding item to cart:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.get('/cart', async (req, res) => {
      try {
        const email = req.query.email;
        const query = { email: email };
        const result = await cartProductsCollection.find(query).toArray();
        res.send(result);
      } catch (error) {
        console.error('Error fetching cart items:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.put('/cart/:id/delete', async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await cartProductsCollection.updateOne(query, {
          $set: { isDeleted: true }
        });
        res.send(result);
      } catch (error) {
        console.error('Error marking item as deleted:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.put('/cart/:id/update-quantity', async (req, res) => {
      const { id } = req.params;
      const { quantity } = req.body;
      console.log(quantity);

      if (typeof quantity !== 'number' || quantity < 1) {
        return res.status(400).json({ error: 'Invalid quantity' });
      }

      try {
        const query = { _id: new ObjectId(id) };
        const updatedProduct = await cartProductsCollection.updateOne(query, { $set: { purchaseQuantity: quantity } });

        if (updatedProduct.modifiedCount > 0) {
          res.json({ message: 'Quantity updated successfully' });
        } else {
          res.status(404).json({ error: 'Product not found' });
        }
      } catch (error) {
        console.error('Error updating quantity:', error); // Enhanced logging
        res.status(500).json({ error: 'Internal server error' });
      }
    });

    app.put('/cart/:id/getback', async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await cartProductsCollection.updateOne(query, {
          $set: { isDeleted: false }
        });
        res.send(result);
      } catch (error) {
        console.error('Error marking item as undeleted:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    app.delete('/cart/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const query = { _id: new ObjectId(id) };
        const result = await cartProductsCollection.deleteOne(query);
        res.send(result);
      } catch (error) {
        console.error('Error deleting item from cart:', error);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    //Orders
    const trans_id = new ObjectId().toString();
    app.post('/orders', async (req, res) => {
      const order = req.body;
      console.log(order);
      const data = {
        total_amount: order.totalPrice,
        currency: 'BDT',
        tran_id: trans_id, // use unique tran_id for each api call
        success_url: `http://localhost:5000/payment/success/${trans_id}`,
        fail_url: 'http://localhost:3030/fail',
        cancel_url: 'http://localhost:3030/cancel',
        ipn_url: 'http://localhost:3030/ipn',
        shipping_method: 'Courier',
        product_name: 'Computer.',
        product_category: 'Electronic',
        product_profile: 'general',
        cus_name: order.name,
        cus_email: order.email_owner,
        cus_add1: order.address_owner,
        cus_add2: 'Dhaka',
        cus_city: 'Dhaka',
        cus_state: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        cus_phone: order.contactNumber,
        cus_fax: '01711111111',
        ship_name: 'Customer Name',
        ship_add1: 'Dhaka',
        ship_add2: 'Dhaka',
        ship_city: 'Dhaka',
        ship_state: 'Dhaka',
        ship_postcode: 1000,
        ship_country: 'Bangladesh',
      };
      const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live)
      sslcz.init(data).then(apiResponse => {
        // Redirect the user to payment gateway
        let GatewayPageURL = apiResponse.GatewayPageURL
        res.send({ url: GatewayPageURL });

        const confirmedOrder = {
          order, paidStatus: false, TranjectionId: trans_id
        }

        const result = ordersCollection.insertOne(confirmedOrder);
        // console.log('Redirecting to: ', GatewayPageURL);
      });
      app.post("/payment/success/:trans_id", async (req, res) => {
        console.log(req.params.trans_id);
        const result = await ordersCollection.updateOne({
          TranjectionId: req.params.trans_id
        }, {
          $set: {
            paidStatus: true,
          }
        });
        if(result.modifiedCount>0){
          res.redirect(
            `http://localhost:5173/payment/suuccess/${req.params/trans_id}`
          );
        }
      })
    });
    // app.post('/orders', async (req, res) => {
    //   try {
    //     const order = req.body;
    //     const result = await ordersCollection.insertOne(order);
    //     res.status(201).send(`New order created with the following id: ${result.insertedId}`);
    //   } catch (error) {
    //     res.status(500).send('Error posting order:', error);
    //   } finally {
    //     await client.close();
    //   }
    // });

    // app.get('/orders/:email', async (req, res) => {
    //   try {
    //     const email = req.params.email;
    //     // console.log(email);
    //     if (!email) {
    //       res.status(400).send("Email query parameter is required");
    //       return;
    //     }

    //     const orders = await ordersCollection.find({ email_owner: email }).toArray();
    //     console.log(orders);
    //     res.status(200).json(orders);
    //   } catch (error) {
    //     res.status(500).send("Error getting order:", error);
    //   }
    // });

    // Global Error Handling Middleware
    app.use((err, req, res, next) => {
      console.error('Global error handler:', err);
      res.status(500).send({ message: 'Internal Server Error' });
    });

    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } catch (error) {
    console.error('Error connecting to MongoDB:', error);
  }
}

run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('App is running');
});

app.listen(port, () => {
  console.log(`This app is running on port ${port}`);
});
