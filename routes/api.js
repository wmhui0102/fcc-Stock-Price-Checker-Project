'use strict';
const sha256 = require("js-sha256");
const helmet = require("helmet");
const mongoose = require('mongoose');
mongoose.connect(process.env.MONGO_URI);

let stockSchema = {
  stock: {type: String, required: true },
  price: {type: Number, required: true},
  likes:{type: Number, required: true},
  address: {type: [String], required: true},
};

let userSchema = {
  ipAddress: {type:String, required: true },
}

let stockData = mongoose.model("StockData", stockSchema);

async function getStock(symbol){
  try{
    const response = await fetch(`https://stock-price-checker-proxy.freecodecamp.rocks/v1/stock/${symbol}/quote`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    //console.log(data);
    return data;
  } catch(err){
    console.error("There was a problem with the fetch operation:", err);
  }
} 


  

module.exports = function (app) {

  //TODO: only 1 like per id
  //TODO: compare 2 stocks (finished)
  //TODO: continue on line 88

  app.use(helmet.contentSecurityPolicy({ directives: { defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"] }}));

  app.route('/api/stock-prices')
    .get(async function (req, res, next){
      let {stock, like} = req.query;
      let ip = sha256(req.ip);
      console.log(stock);
      console.log(ip);
      if(like === undefined){
        like = "false";
      }
      
      
      console.log(like)
      if(!Array.isArray(stock)){
        let data = await getStock(stock);
        console.log(data);
        let localData;
        if(like === "true"){
          localData = await stockData.findOne({stock: stock});
          console.log("Database data: ", localData);
          if(localData){ 
            //if stock exist in db and like
            if(!localData.address.includes(ip)){
              //ip not exist in db
              localData = await  stockData.findOneAndUpdate({stock: stock}, 
                {price: data.latestPrice, $inc: {likes: 1 }, $push: {address: ip}},
                {
                  upsert: true,
                  new: true,
                }
              );
            } else {
              //ip exist in db (cant like again)
              localData = await  stockData.findOneAndUpdate({stock: stock}, 
                {price: data.latestPrice},
                {
                  upsert: true,
                  new: true,
                }
              );
            }

          }else{
            //stock not exist in db
            localData = await  stockData.findOneAndUpdate({stock: stock}, 
                {price: data.latestPrice, $inc: {likes: 1 }, $push: {address: ip}},
                {
                  upsert: true,
                  new: true,
                }
              );
          }
          
          
        //TODO: Continue implement check ip here
        }else if(like === "false"){
          localData = await stockData.findOneAndUpdate({stock: stock},
            {price: data.latestPrice},
            {
              upsert: true,
              new: true,
            }
          );
          console.log("Database data: ", localData);
        }
        
        console.log(localData);
          /*localData = await  stockData.findOneAndUpdate({stock: stock}, 
          like ? {price: data.latestPrice, $inc: {likes: 1 }} : {price: data.latestPrice},
          {
            upsert: true,
            new: true,
          }
        );*/
        
        let result = {
          stock: stock,
          price: data.latestPrice,
          likes: localData.likes ? localData.likes : 0,
        };

        res.send({stockData:result});
        next();
        } else {
          //compare case
          let resultData = [];
          let data = await getStock(stock[0]);
          let localData;
          if(like === "true"){
            localData = await stockData.findOne({stock:stock[0]});
            if(localData){
              if(!localData.address.includes(ip)){
                localData = await  stockData.findOneAndUpdate({stock: stock[0]}, 
                  {price: data.latestPrice, $inc: {likes: 1 }},
                  {
                    upsert: true,
                    new: true,
                  }
                );
                resultData.push({
                  stock: stock[0],
                  price: data.latestPrice,
                  likes: localData.likes ? localData.likes : 0,
                });
              }else{
                localData = await stockData.findOneAndUpdate({stock: stock[0]},
                  {price: data.latestPrice},
                  {
                    upsert: true,
                    new: true,
                  }
                );
                resultData.push({
                  stock: stock[0],
                  price: data.latestPrice,
                  likes: localData.likes ? localData.likes : 0,
                });
              }
              
            }else{
              resultData.push({
                likes: 0,
              });
            }
            /*localData = await  stockData.findOneAndUpdate({stock: stock[0]}, 
              {price: data.latestPrice, $inc: {likes: 1 }},
              {
                upsert: true,
                new: true,
              }
            );
            resultData.push({
              stock: stock[0],
              price: data.latestPrice,
              likes: localData.likes ? localData.likes : 0,
            });*/
            data = await getStock(stock[1]);
            localData = await stockData.findOne({stock: stock[1]})
            if(localData){
              if(!localData.address.includes(ip)){
                localData = await stockData.findOneAndUpdate({stock: stock[1]}, 
                  {price: data.latestPrice, $inc: {likes: 1 }},
                  {
                    upsert: true,
                    new: true,
                  }
                );
                resultData.push({
                  stock: stock[1],
                  price: data.latestPrice,
                  likes: localData.likes ? localData.likes : 0,
                });
              }else{
                localData = await stockData.findOneAndUpdate({stock: stock[1]},
                  {price: data.latestPrice},
                  {
                    upsert: true,
                    new: true,
                  }
                );
                resultData.push({
                  stock: stock[1],
                  price: data.latestPrice,
                  likes: localData.likes ? localData.likes : 0,
                });

              }
              
            }else{
              resultData.push({
                likes: 0,
              });
            }
            /*localData = await stockData.findOneAndUpdate({stock: stock[1]}, 
              {price: data.latestPrice, $inc: {likes: 1 }},
              {
                upsert: true,
                new: true,
              }
            );
            resultData.push({
              stock: stock[1],
              price: data.latestPrice,
              likes: localData.likes ? localData.likes : 0,
            });*/

          } else if (like === "false"){
            localData = await  stockData.findOneAndUpdate({stock: stock[0]}, 
              {price: data.latestPrice},
              {
                upsert: true,
                new: true,
              }
            );
            resultData.push({
              stock: stock[0],
              price: data.latestPrice,
              likes: localData.likes ? localData.likes : 0,
            });
            data = await getStock(stock[1]);
            localData = await stockData.findOneAndUpdate({stock: stock[1]}, 
              {price: data.latestPrice},
              {
                upsert: true,
                new: true,
              }
            );
            resultData.push({
              stock: stock[1],
              price: data.latestPrice,
              likes: localData.likes ? localData.likes : 0,
            });
          }
          let finalResult = []
          
          finalResult.push({
            stock: resultData[0].stock,
            price: resultData[0].price,
            rel_likes: resultData[0].likes - resultData[1].likes,
          });
          finalResult.push({
            stock: resultData[1].stock,
            price: resultData[1].price,
            rel_likes: resultData[1].likes - resultData[0].likes,
          });
          
          res.send({stockData:finalResult});
          next();
        }
        
      
    });
    
};
