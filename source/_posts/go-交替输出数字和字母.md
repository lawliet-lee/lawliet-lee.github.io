---
title: GO-交替输出数字和字母
categories: GO
---
//12AB34CD56EF78GH910IJ1112KL1314MN1516OP1718QR1920ST2122UV2324WX2526YZ2728

第一种：

```go
package main

import (
	"fmt"
	"sync"
)

var channel = make(chan bool, 1)

func main() {
	var wg sync.WaitGroup
	wg.Add(2)
	go func() {
		defer wg.Done()
		for i := 1; i < 29; i++ {
			for {
				if len(channel) == 0 {
					break
				}
			}
			fmt.Print(i)
			if i%2 == 0 {
				channel <- true
			}
		}
	}()
	go func() {
		defer wg.Done()
		for i := 'A'; i <= 'Z'; i++ {
			for {
				if len(channel) == 1 {
					break
				}
			}
			fmt.Print(string(i))
			if i%2 == 0 {
				<-channel
			}
		}
	}()
	wg.Wait()
}

```

第二种：

```go
package main

import (
	"fmt"
	"sync"
)

func main() {
	letter, number := make(chan bool), make(chan bool)
	wait := sync.WaitGroup{}

	go func() {
		i := 1
		for {
			select {
			case <-number:
				fmt.Print(i)
				i++
				fmt.Print(i)
				i++
				letter <- true
			}
		}
	}()
	wait.Add(1)
	go func(wait *sync.WaitGroup) {
		i := 'A'
		for {
			select {
			case <-letter:
				if i >= 'Z' {
					wait.Done()
					return
				}

				fmt.Print(string(i))
				i++
				fmt.Print(string(i))
				i++
				number <- true
			}

		}
	}(&wait)
	number <- true
	wait.Wait()
}
```

