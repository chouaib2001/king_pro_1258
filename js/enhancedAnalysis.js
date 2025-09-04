// Enhanced Trading Analysis Functions
// This file contains additional analysis capabilities requested by the user

// Liquidity Analysis Function
function performLiquidityAnalysis(candles, imageHeight) {
    if (candles.length < 20) return {
        signal: 'HOLD',
        strength: 0,
        accumulationZones: [],
        distributionZones: [],
        hiddenLiquidity: []
    };

    // Detect accumulation zones (areas where buying pressure is strong)
    const accumulationZones = detectAccumulationZones(candles, imageHeight);
    
    // Detect distribution zones (areas where selling pressure is strong)
    const distributionZones = detectDistributionZones(candles, imageHeight);
    
    // Detect hidden liquidity (areas with potential order flow)
    const hiddenLiquidity = detectHiddenLiquidity(candles, imageHeight);
    
    // Determine overall signal based on zone analysis
    let signal = 'HOLD';
    let strength = 0;
    
    // If current price is near an accumulation zone, suggest BUY
    const currentPrice = candles[candles.length - 1].close;
    const nearestAccumulation = findNearestZone(accumulationZones, currentPrice);
    const nearestDistribution = findNearestZone(distributionZones, currentPrice);
    
    if (nearestAccumulation && !nearestDistribution) {
        signal = 'BUY';
        strength = nearestAccumulation.strength;
    } else if (nearestDistribution && !nearestAccumulation) {
        signal = 'SELL';
        strength = nearestDistribution.strength;
    } else if (nearestAccumulation && nearestDistribution) {
        // Compare distances and strengths
        const distToAcc = Math.abs(currentPrice - nearestAccumulation.level);
        const distToDist = Math.abs(currentPrice - nearestDistribution.level);
        
        if (distToAcc < distToDist && nearestAccumulation.strength > 0.5) {
            signal = 'BUY';
            strength = nearestAccumulation.strength;
        } else if (distToDist < distToAcc && nearestDistribution.strength > 0.5) {
            signal = 'SELL';
            strength = nearestDistribution.strength;
        }
    }
    
    return {
        signal: signal,
        strength: strength,
        accumulationZones: accumulationZones,
        distributionZones: distributionZones,
        hiddenLiquidity: hiddenLiquidity
    };
}

// Detect accumulation zones where buyers are active
function detectAccumulationZones(candles, imageHeight) {
    const zones = [];
    const lookbackPeriod = Math.min(50, candles.length);
    const recentCandles = candles.slice(-lookbackPeriod);
    
    // Find areas with higher buying pressure
    for (let i = 5; i < recentCandles.length - 5; i++) {
        const candle = recentCandles[i];
        const prevCandles = recentCandles.slice(Math.max(0, i - 5), i);
        const nextCandles = recentCandles.slice(i + 1, Math.min(recentCandles.length, i + 6));
        
        // Check if this is a potential accumulation area
        // Look for candles with long lower wicks and bullish close
        if (candle.lowerWickRatio > 0.4 && candle.isGreen) {
            // Check if followed by upward momentum
            const upwardMomentum = nextCandles.some(c => c.close > candle.close);
            
            if (upwardMomentum) {
                // Calculate zone strength based on wick size and follow-through
                const strength = Math.min(1, (candle.lowerWickRatio * 0.7 + (upwardMomentum ? 0.3 : 0)));
                
                zones.push({
                    level: candle.low,
                    strength: strength,
                    type: 'accumulation',
                    index: i
                });
            }
        }
        
        // Also look for areas where price bounced multiple times
        const bounceCount = countBouncesAtLevel(recentCandles, candle.low, imageHeight * 0.01);
        if (bounceCount >= 2) {
            zones.push({
                level: candle.low,
                strength: Math.min(1, bounceCount * 0.3),
                type: 'accumulation',
                index: i
            });
        }
    }
    
    // Remove duplicates and sort by strength
    return deduplicateZones(zones).sort((a, b) => b.strength - a.strength).slice(0, 5);
}

// Detect distribution zones where sellers are active
function detectDistributionZones(candles, imageHeight) {
    const zones = [];
    const lookbackPeriod = Math.min(50, candles.length);
    const recentCandles = candles.slice(-lookbackPeriod);
    
    // Find areas with higher selling pressure
    for (let i = 5; i < recentCandles.length - 5; i++) {
        const candle = recentCandles[i];
        const prevCandles = recentCandles.slice(Math.max(0, i - 5), i);
        const nextCandles = recentCandles.slice(i + 1, Math.min(recentCandles.length, i + 6));
        
        // Check if this is a potential distribution area
        // Look for candles with long upper wicks and bearish close
        if (candle.upperWickRatio > 0.4 && candle.isRed) {
            // Check if followed by downward momentum
            const downwardMomentum = nextCandles.some(c => c.close < candle.close);
            
            if (downwardMomentum) {
                // Calculate zone strength based on wick size and follow-through
                const strength = Math.min(1, (candle.upperWickRatio * 0.7 + (downwardMomentum ? 0.3 : 0)));
                
                zones.push({
                    level: candle.high,
                    strength: strength,
                    type: 'distribution',
                    index: i
                });
            }
        }
        
        // Also look for areas where price rejected multiple times
        const rejectionCount = countRejectionsAtLevel(recentCandles, candle.high, imageHeight * 0.01);
        if (rejectionCount >= 2) {
            zones.push({
                level: candle.high,
                strength: Math.min(1, rejectionCount * 0.3),
                type: 'distribution',
                index: i
            });
        }
    }
    
    // Remove duplicates and sort by strength
    return deduplicateZones(zones).sort((a, b) => b.strength - a.strength).slice(0, 5);
}

// Detect hidden liquidity areas
function detectHiddenLiquidity(candles, imageHeight) {
    const liquidityAreas = [];
    const lookbackPeriod = Math.min(30, candles.length);
    const recentCandles = candles.slice(-lookbackPeriod);
    
    // Look for areas with low volatility and volume (hidden liquidity)
    for (let i = 3; i < recentCandles.length - 3; i++) {
        const window = recentCandles.slice(Math.max(0, i - 3), i + 4);
        
        // Calculate average range for this window
        const avgRange = window.reduce((sum, c) => sum + (c.high - c.low), 0) / window.length;
        const overallRange = Math.max(...window.map(c => c.high)) - Math.min(...window.map(c => c.low));
        
        // If the overall range is small compared to individual candles, it might be a liquidity area
        if (overallRange < avgRange * 1.5) {
            const midpoint = (Math.max(...window.map(c => c.high)) + Math.min(...window.map(c => c.low))) / 2;
            
            liquidityAreas.push({
                level: midpoint,
                strength: 1 - (overallRange / avgRange),
                type: 'hidden',
                index: i
            });
        }
    }
    
    return deduplicateZones(liquidityAreas).sort((a, b) => b.strength - a.strength).slice(0, 3);
}

// Count how many times price bounced at a specific level
function countBouncesAtLevel(candles, level, tolerance) {
    let bounces = 0;
    
    for (let i = 1; i < candles.length - 1; i++) {
        const prev = candles[i - 1];
        const current = candles[i];
        const next = candles[i + 1];
        
        // Check if price touched the level and bounced up
        if (Math.abs(current.low - level) < tolerance && 
            current.close > current.open && 
            next.close > current.close) {
            bounces++;
        }
    }
    
    return bounces;
}

// Count how many times price was rejected at a specific level
function countRejectionsAtLevel(candles, level, tolerance) {
    let rejections = 0;
    
    for (let i = 1; i < candles.length - 1; i++) {
        const prev = candles[i - 1];
        const current = candles[i];
        const next = candles[i + 1];
        
        // Check if price touched the level and was rejected downward
        if (Math.abs(current.high - level) < tolerance && 
            current.close < current.open && 
            next.close < current.close) {
            rejections++;
        }
    }
    
    return rejections;
}

// Remove duplicate zones that are too close to each other
function deduplicateZones(zones) {
    if (zones.length <= 1) return zones;
    
    const result = [];
    const usedLevels = new Set();
    
    for (const zone of zones) {
        let isDuplicate = false;
        
        for (const usedLevel of usedLevels) {
            // If levels are within 1% of each other, consider them duplicates
            if (Math.abs(zone.level - usedLevel) / ((zone.level + usedLevel) / 2) < 0.01) {
                isDuplicate = true;
                break;
            }
        }
        
        if (!isDuplicate) {
            result.push(zone);
            usedLevels.add(zone.level);
        }
    }
    
    return result;
}

// Find the nearest zone to a given price level
function findNearestZone(zones, price) {
    if (zones.length === 0) return null;
    
    let nearest = zones[0];
    let minDistance = Math.abs(price - zones[0].level);
    
    for (let i = 1; i < zones.length; i++) {
        const distance = Math.abs(price - zones[i].level);
        if (distance < minDistance) {
            minDistance = distance;
            nearest = zones[i];
        }
    }
    
    return nearest;
}

// Quantitative Analysis Function with RSI, MACD, and Bollinger Bands
function performQuantitativeAnalysis(candles) {
    if (candles.length < 20) return {
        signal: 'HOLD',
        strength: 0,
        indicators: null
    };

    // Calculate RSI
    const rsi = calculateRSI(candles, 14);
    
    // Calculate MACD
    const macd = calculateMACD(candles, 12, 26, 9);
    
    // Calculate Bollinger Bands
    const bollingerBands = calculateBollingerBands(candles, 20, 2);
    
    // Calculate volatility
    const volatility = calculateVolatility(candles, 14);
    
    // Calculate trend strength
    const trendStrength = calculateTrendStrength(candles, 20);
    
    // Determine signal based on indicator analysis
    let signal = 'HOLD';
    let strength = 0;
    
    // RSI signals
    if (rsi > 70) {
        signal = 'SELL'; // Overbought
        strength = Math.min(1, (rsi - 70) / 30); // Strength based on how overbought
    } else if (rsi < 30) {
        signal = 'BUY'; // Oversold
        strength = Math.min(1, (30 - rsi) / 30); // Strength based on how oversold
    }
    
    // MACD signals (higher priority)
    if (macd && macd.histogram !== undefined) {
        if (macd.histogram > 0 && macd.histogram > macd.signal) {
            signal = 'BUY';
            strength = Math.min(1, macd.histogram / 2); // Normalize strength
        } else if (macd.histogram < 0 && macd.histogram < macd.signal) {
            signal = 'SELL';
            strength = Math.min(1, Math.abs(macd.histogram) / 2); // Normalize strength
        }
    }
    
    // Bollinger Band signals
    if (bollingerBands) {
        const currentPrice = candles[candles.length - 1].close;
        
        // Price touching upper band in uptrend
        if (currentPrice > bollingerBands.upper && trendStrength > 0.3) {
            signal = 'BUY';
            strength = Math.max(strength, 0.7);
        }
        // Price touching lower band in downtrend
        else if (currentPrice < bollingerBands.lower && trendStrength < -0.3) {
            signal = 'SELL';
            strength = Math.max(strength, 0.7);
        }
        // Price outside bands (extreme condition)
        else if (currentPrice > bollingerBands.upper * 1.02) {
            signal = 'SELL';
            strength = 0.9;
        } else if (currentPrice < bollingerBands.lower * 0.98) {
            signal = 'BUY';
            strength = 0.9;
        }
    }
    
    return {
        signal: signal,
        strength: strength,
        indicators: {
            rsi: rsi,
            macd: macd,
            bollingerBands: bollingerBands,
            volatility: volatility,
            trendStrength: trendStrength
        }
    };
}

// Calculate Relative Strength Index (RSI)
function calculateRSI(candles, period) {
    if (candles.length < period + 1) return null;
    
    let gains = 0;
    let losses = 0;
    
    // Calculate initial average gain and loss
    for (let i = 1; i <= period; i++) {
        const change = candles[i].close - candles[i - 1].close;
        if (change > 0) {
            gains += change;
        } else {
            losses -= change; // Losses are positive values
        }
    }
    
    let avgGain = gains / period;
    let avgLoss = losses / period;
    
    // Calculate RSI for the rest of the data
    let rs, rsi;
    for (let i = period + 1; i < candles.length; i++) {
        const change = candles[i].close - candles[i - 1].close;
        const gain = change > 0 ? change : 0;
        const loss = change < 0 ? -change : 0;
        
        avgGain = (avgGain * (period - 1) + gain) / period;
        avgLoss = (avgLoss * (period - 1) + loss) / period;
        
        rs = avgGain / avgLoss;
        rsi = 100 - (100 / (1 + rs));
    }
    
    return rsi || 50; // Return 50 as neutral if undefined
}

// Calculate MACD (Moving Average Convergence Divergence)
function calculateMACD(candles, fastPeriod, slowPeriod, signalPeriod) {
    if (candles.length < slowPeriod + signalPeriod) return null;
    
    // Calculate EMAs
    const fastEMA = calculateEMA(candles, fastPeriod);
    const slowEMA = calculateEMA(candles, slowPeriod);
    
    if (!fastEMA || !slowEMA) return null;
    
    // Calculate MACD line
    const macdLine = fastEMA.values.map((fast, i) => fast - slowEMA.values[i]);
    
    // Calculate signal line (EMA of MACD line)
    const signalLineValues = calculateEMAArray(macdLine, signalPeriod);
    
    if (!signalLineValues) return null;
    
    // Calculate histogram
    const histogram = macdLine.map((macd, i) => {
        if (i < signalLineValues.values.length) {
            const signalIndex = signalLineValues.values.length - macdLine.length + i;
            return macd - signalLineValues.values[signalIndex];
        }
        return 0;
    });
    
    return {
        macd: macdLine[macdLine.length - 1],
        signal: signalLineValues.values[signalLineValues.values.length - 1],
        histogram: histogram[histogram.length - 1]
    };
}

// Calculate EMA for an array of values
function calculateEMAArray(values, period) {
    if (values.length < period) return null;
    
    // Calculate smoothing factor
    const k = 2 / (period + 1);
    
    // Calculate simple moving average for first value
    const sma = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
    
    // Calculate EMA values
    const emaValues = [sma];
    
    for (let i = period; i < values.length; i++) {
        const ema = values[i] * k + emaValues[emaValues.length - 1] * (1 - k);
        emaValues.push(ema);
    }
    
    return {
        values: emaValues
    };
}

// Calculate Bollinger Bands
function calculateBollingerBands(candles, period, multiplier) {
    if (candles.length < period) return null;
    
    const closes = candles.map(c => c.close);
    const sma = calculateSMA(candles, period);
    
    if (!sma) return null;
    
    // Calculate standard deviation
    let sum = 0;
    for (let i = candles.length - period; i < candles.length; i++) {
        sum += Math.pow(candles[i].close - sma, 2);
    }
    const stdDev = Math.sqrt(sum / period);
    
    // Calculate bands
    const upper = sma + (stdDev * multiplier);
    const lower = sma - (stdDev * multiplier);
    
    return {
        middle: sma,
        upper: upper,
        lower: lower,
        width: upper - lower
    };
}

// Calculate Simple Moving Average
function calculateSMA(candles, period) {
    if (candles.length < period) return null;
    
    const sum = candles.slice(-period).reduce((a, b) => a + b.close, 0);
    return sum / period;
}

// Calculate EMA (Exponential Moving Average)
function calculateEMA(candles, period) {
    if (candles.length < period) return null;
    
    // Calculate smoothing factor
    const k = 2 / (period + 1);
    
    // Calculate simple moving average for first value
    const sma = calculateSMA(candles, period);
    if (!sma) return null;
    
    // Calculate EMA values
    const emaValues = [sma];
    
    for (let i = period; i < candles.length; i++) {
        const close = candles[i].close;
        const ema = close * k + emaValues[emaValues.length - 1] * (1 - k);
        emaValues.push(ema);
    }
    
    return {
        value: emaValues[emaValues.length - 1],
        values: emaValues
    };
}

// Calculate volatility (standard deviation of returns)
function calculateVolatility(candles, period) {
    if (candles.length < period + 1) return 0;
    
    // Calculate returns
    const returns = [];
    for (let i = 1; i < candles.length; i++) {
        const returnPct = (candles[i].close - candles[i - 1].close) / candles[i - 1].close;
        returns.push(returnPct);
    }
    
    // Calculate standard deviation of returns
    const recentReturns = returns.slice(-period);
    const avgReturn = recentReturns.reduce((a, b) => a + b, 0) / recentReturns.length;
    
    let sum = 0;
    for (const ret of recentReturns) {
        sum += Math.pow(ret - avgReturn, 2);
    }
    
    const variance = sum / recentReturns.length;
    return Math.sqrt(variance);
}

// Calculate trend strength
function calculateTrendStrength(candles, period) {
    if (candles.length < period) return 0;
    
    const recentCandles = candles.slice(-period);
    const firstPrice = recentCandles[0].close;
    const lastPrice = recentCandles[recentCandles.length - 1].close;
    
    // Calculate percentage change
    const pctChange = (lastPrice - firstPrice) / firstPrice;
    
    // Normalize to -1 to 1 range
    return Math.max(-1, Math.min(1, pctChange * 10));
}

// Round Number Analysis Function
function performRoundNumberAnalysis(candles, imageHeight) {
    if (candles.length < 5) return {
        signal: 'HOLD',
        strength: 0,
        roundNumbers: []
    };

    // Get current price
    const currentPrice = candles[candles.length - 1].close;
    
    // Find round numbers near current price
    const roundNumbers = findNearbyRoundNumbers(currentPrice, imageHeight);
    
    // Check if price is approaching a round number
    let signal = 'HOLD';
    let strength = 0;
    let nearestRoundNumber = null;
    let minDistance = Infinity;
    
    for (const roundNum of roundNumbers) {
        const distance = Math.abs(currentPrice - roundNum.level);
        if (distance < minDistance) {
            minDistance = distance;
            nearestRoundNumber = roundNum;
        }
    }
    
    // If we found a nearby round number, check if price is approaching it
    if (nearestRoundNumber) {
        const priceChange = candles[candles.length - 1].close - candles[candles.length - 2].close;
        
        // If price is moving toward the round number
        if ((priceChange > 0 && candles[candles.length - 1].close < nearestRoundNumber.level) ||
            (priceChange < 0 && candles[candles.length - 1].close > nearestRoundNumber.level)) {
            
            // Check if we're within 1% of the round number
            const threshold = currentPrice * 0.01;
            if (minDistance < threshold) {
                signal = priceChange > 0 ? 'BUY' : 'SELL';
                strength = 1 - (minDistance / threshold); // Strength based on proximity
            }
        }
    }
    
    return {
        signal: signal,
        strength: strength,
        roundNumbers: roundNumbers
    };
}

// Find nearby round numbers (psychological price levels)
function findNearbyRoundNumbers(currentPrice, imageHeight) {
    const roundNumbers = [];
    
    // Determine the scale of the price (for proper rounding)
    const scale = Math.pow(10, Math.floor(Math.log10(currentPrice)) - 1);
    
    // Find round numbers in the vicinity
    const base = Math.floor(currentPrice / scale) * scale;
    
    // Add round numbers above and below current price
    for (let i = -5; i <= 5; i++) {
        const roundNum = base + (i * scale);
        
        // Only include positive round numbers
        if (roundNum > 0) {
            // Calculate strength based on "roundness" (how many zeros)
            let zeros = 0;
            let temp = roundNum;
            while (temp % 10 === 0 && temp > 0) {
                zeros++;
                temp /= 10;
            }
            
            // More zeros = stronger psychological level
            const strength = Math.min(1, zeros / 5);
            
            roundNumbers.push({
                level: roundNum,
                strength: strength,
                type: 'round_number'
            });
        }
    }
    
    return roundNumbers;
}

// Enhanced candlestick pattern detection with additional patterns
function detectAdditionalCandlestickPatterns(candles) {
    if (candles.length < 5) return [];

    const patterns = [];
    const len = candles.length;

    // Get recent candles for analysis
    const c0 = candles[len - 1]; // Latest
    const c1 = candles[len - 2]; // Previous
    const c2 = candles[len - 3]; // Two back
    const c3 = candles[len - 4]; // Three back
    const c4 = candles[len - 5]; // Four back

    // Bullish Breakaway Pattern
    if (c4.isRed && c3.isRed && c2.bodyRatio < 0.3 && c1.isRed && c0.isGreen &&
        c0.close > c1.close) {
        patterns.push({
            name: 'Bullish Breakaway',
            signal: 'BUY',
            strength: 0.8,
            description: 'Bullish Reversal After Downtrend',
            context: 'Oversold'
        });
    }

    // Bearish Breakaway Pattern
    if (c4.isGreen && c3.isGreen && c2.bodyRatio < 0.3 && c1.isGreen && c0.isRed &&
        c0.close < c1.close) {
        patterns.push({
            name: 'Bearish Breakaway',
            signal: 'SELL',
            strength: 0.8,
            description: 'Bearish Reversal After Uptrend',
            context: 'Overbought'
        });
    }

    // Mat Hold Pattern
    if (c4.isGreen && c3.isRed && c2.isRed && c1.isRed && c0.isGreen &&
        c0.close > c4.close && c3.close < c4.close && c2.close < c3.close && c1.close < c2.close) {
        patterns.push({
            name: 'Mat Hold',
            signal: 'BUY',
            strength: 0.75,
            description: 'Bullish Continuation Pattern',
            context: 'Uptrend'
        });
    }

    // Advance Block Pattern
    if (c2.isGreen && c1.isGreen && c0.isGreen &&
        c1.high > c2.high && c0.high > c1.high &&
        c1.close < c2.close && c0.close < c1.close) {
        patterns.push({
            name: 'Advance Block',
            signal: 'SELL',
            strength: 0.65,
            description: 'Bearish Reversal Pattern',
            context: 'Overbought'
        });
    }

    // Deliberation Pattern
    if (c2.isGreen && c1.isGreen && c0.isGreen &&
        c1.high > c2.high && c0.high < c1.high &&
        c1.close > c2.close && c0.close < c1.close) {
        patterns.push({
            name: 'Deliberation',
            signal: 'SELL',
            strength: 0.7,
            description: 'Bullish Exhaustion Pattern',
            context: 'Uptrend'
        });
    }

    return patterns;
}

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        performLiquidityAnalysis,
        performQuantitativeAnalysis,
        performRoundNumberAnalysis,
        detectAdditionalCandlestickPatterns
    };
}